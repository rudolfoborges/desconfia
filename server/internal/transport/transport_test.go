package transport

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/coder/websocket"

	"desconfia/server/internal/game"
	"desconfia/server/internal/rooms"
)

type tester struct {
	t    *testing.T
	conn *websocket.Conn
}

func dial(t *testing.T, base, code, name, token string) *tester {
	t.Helper()
	c, _, err := websocket.Dial(t.Context(), "ws"+strings.TrimPrefix(base, "http")+"/ws?room="+code, nil)
	if err != nil {
		t.Fatal(err)
	}
	c.SetReadLimit(1 << 20)
	t.Cleanup(func() { c.CloseNow() })
	p := &tester{t, c}
	p.send(map[string]any{"t": "hello", "name": name, "token": token, "plays": map[string]int{}})
	return p
}

func (p *tester) send(v any) {
	p.t.Helper()
	b, _ := json.Marshal(v)
	if err := p.conn.Write(p.t.Context(), websocket.MessageText, b); err != nil {
		p.t.Fatal(err)
	}
}

// wait reads until it finds the message asked for.
func (p *tester) wait(what string, ok func(m map[string]any) bool) map[string]any {
	p.t.Helper()
	ctx, cancel := context.WithTimeout(p.t.Context(), 5*time.Second)
	defer cancel()
	for {
		_, b, err := p.conn.Read(ctx)
		if err != nil {
			p.t.Fatalf("waiting for %s: %v", what, err)
		}
		var m map[string]any
		json.Unmarshal(b, &m)
		if ok(m) {
			return m
		}
	}
}

func kind(k string) func(map[string]any) bool {
	return func(m map[string]any) bool { return m["t"] == k }
}

// Whoever joins the call needs to know where to connect; an empty list still has to be a list.
func TestVoiceServersReachTheBrowser(t *testing.T) {
	for want, ice := range map[string][]string{`{"ice":[]}`: nil, `{"ice":["stun:example:3478"]}`: {"stun:example:3478"}} {
		rec := httptest.NewRecorder()
		NewHandler(rooms.NewHub(game.Default, nil), Options{WebDir: t.TempDir(), ICE: ice}).ServeHTTP(rec, httptest.NewRequest("GET", "/api/voice", nil))
		if got := strings.TrimSpace(rec.Body.String()); got != want {
			t.Errorf("got %s, want %s", got, want)
		}
	}
}

func newServer(t *testing.T) (string, string) {
	t.Helper()
	srv := httptest.NewServer(NewHandler(rooms.NewHub(game.Default, nil), Options{WebDir: t.TempDir(), ICE: nil}))
	t.Cleanup(srv.Close)
	res, err := http.Post(srv.URL+"/api/rooms", "", nil)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	var out struct{ Code string }
	json.NewDecoder(res.Body).Decode(&out)
	if len(out.Code) != 5 {
		t.Fatalf("code %q", out.Code)
	}
	return srv.URL, out.Code
}

func token(c string) string { return strings.Repeat(c, 20) }

func TestJoinPlayAndComeBack(t *testing.T) {
	url, code := newServer(t)
	ana := dial(t, url, strings.ToLower(code), "Ana", token("a"))
	hi := ana.wait("welcome", kind("welcome"))
	if s, _ := hi["scenario"].(map[string]any); s["id"] != "" || hi["phase"] != "lobby" {
		t.Fatalf("the room was born in %v, %v", hi["scenario"], hi["phase"])
	}
	bia := dial(t, url, code, "Bia", token("b"))
	you := bia.wait("welcome", kind("welcome"))["you"]

	bia.send(map[string]any{"t": "choose", "id": "mansion"}) // only Ana, who created the room, picks the place
	ana.send(map[string]any{"t": "choose", "id": "hotel"})
	if v := bia.wait("seating", func(m map[string]any) bool { return m["t"] == "venues" && m["pick"] != "" }); v["pick"] != "hotel" || len(v["list"].([]any)) != len(game.Scenarios) {
		t.Fatalf("venues %v", v)
	}
	bia.send(map[string]any{"t": "start"}) // and only she starts the match
	bia.send(map[string]any{"t": "character", "id": "chef"})
	still := ana.wait("choice", func(m map[string]any) bool {
		return m["t"] == "start" || m["t"] == "s" && strings.Contains(fmt.Sprint(m["players"]), "character:chef chose:true")
	})
	if still["t"] == "start" {
		t.Fatal("somebody who did not create the room started the match")
	}
	ana.send(map[string]any{"t": "start"})
	ana.wait("start", kind("start"))
	first := bia.wait("start", kind("start"))
	if h, _ := first["house"].(map[string]any); first["scenario"] != "hotel" || len(h["boxes"].([]any)) == 0 {
		t.Fatalf("the match started in %v", first["scenario"])
	}

	bia.conn.CloseNow()
	ana.wait("pause", func(m map[string]any) bool { return m["t"] == "s" && m["paused"] == true })
	back := dial(t, url, code, "Bia", token("b"))
	if got := back.wait("back", kind("welcome"))["you"]; got != you {
		t.Fatalf("came back as %v, was %v", got, you)
	}
	ana.wait("resume", func(m map[string]any) bool { return m["t"] == "s" && m["paused"] == false })
}

func TestFullAndMissingRooms(t *testing.T) {
	url, code := newServer(t)
	for i := range game.MaxPlayers {
		c := string(rune('a' + i))
		dial(t, url, code, c, token(c)).wait("welcome", kind("welcome"))
	}
	dial(t, url, code, "z", token("z")).wait("full room", kind("full"))
	dial(t, url, "ZZZZZ", "e", token("e")).wait("room that does not exist", kind("gone"))
}

func TestCreateChoosesScenario(t *testing.T) {
	url, _ := newServer(t)
	for id, want := range map[string]int{"mansion": http.StatusOK, "moon": http.StatusBadRequest} {
		res, err := http.Post(url+"/api/rooms?scenario="+id, "", nil)
		if err != nil {
			t.Fatal(err)
		}
		res.Body.Close()
		if res.StatusCode != want {
			t.Errorf("%s: %d, want %d", id, res.StatusCode, want)
		}
	}
}

func TestVoiceSignalsReachOnlyTheOther(t *testing.T) {
	url, code := newServer(t)
	people := map[string]*tester{}
	ids := map[string]any{}
	for _, c := range []string{"a", "b", "c"} {
		people[c] = dial(t, url, code, c, token(c))
		ids[c] = people[c].wait("welcome", kind("welcome"))["you"]
	}
	long := strings.Repeat("v=0 ", 2000)
	people["a"].send(map[string]any{"t": "signal", "to": ids["b"], "data": long})
	if m := people["b"].wait("message", kind("signal")); m["from"] != ids["a"] || m["data"] != long {
		t.Fatalf("mixed-up message: from %v", m["from"])
	}
	people["c"].send(map[string]any{"t": "signal", "to": ids["c"], "data": "for me"})
	people["a"].send(map[string]any{"t": "signal", "to": 99, "data": "for nobody"})
	states := 0
	people["c"].wait("three pictures without a message", func(m map[string]any) bool {
		if m["t"] == "signal" {
			t.Fatal("the message reached whoever it should not")
		}
		if m["t"] == "s" {
			states++
		}
		return states == 3
	})
}

func TestReportAnswersWhoSentIt(t *testing.T) {
	url, code := newServer(t)
	a, b := dial(t, url, code, "a", token("a")), dial(t, url, code, "b", token("b"))
	a.wait("welcome", kind("welcome"))
	other := b.wait("welcome", kind("welcome"))["you"]
	a.send(map[string]any{"t": "report", "who": other, "reason": "insult"})
	if m := a.wait("the answer", kind("reported")); m["who"] != other {
		t.Errorf("the answer is about %v; want %v", m["who"], other)
	}
}

// The published page lives at another address, and only that one can use the API there.
func TestOnlyKnownPagesUseTheAPI(t *testing.T) {
	srv := httptest.NewServer(NewHandler(rooms.NewHub(game.Default, nil), Options{WebDir: t.TempDir(), Origins: []string{"game.example.com"}}))
	defer srv.Close()
	for origin, ok := range map[string]bool{"https://game.example.com": true, "https://other.example.com": false} {
		req, _ := http.NewRequest("POST", srv.URL+"/api/rooms", nil)
		req.Header.Set("Origin", origin)
		res, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		res.Body.Close()
		if got := res.Header.Get("Access-Control-Allow-Origin"); (got == origin) != ok {
			t.Errorf("%s: %q", origin, got)
		}
		c, _, err := websocket.Dial(t.Context(), "ws"+strings.TrimPrefix(srv.URL, "http")+"/ws?room=AAAAA", &websocket.DialOptions{HTTPHeader: http.Header{"Origin": {origin}}})
		if (err == nil) != ok {
			t.Errorf("%s: connection %v", origin, err)
		}
		if c != nil {
			c.CloseNow()
		}
	}
}

// Somebody may be on a page from before the change of names while the server is replaced.
func TestPagesWithTheOldNames(t *testing.T) {
	url, code := newServer(t)
	res, err := http.Get(url + "/api/voz")
	if err != nil {
		t.Fatal(err)
	}
	res.Body.Close()
	if res.StatusCode != http.StatusOK {
		t.Errorf("voice servers: %d", res.StatusCode)
	}
	c, _, err := websocket.Dial(t.Context(), "ws"+strings.TrimPrefix(url, "http")+"/ws?sala="+code, nil)
	if err != nil {
		t.Fatal(err)
	}
	c.SetReadLimit(1 << 20)
	defer c.CloseNow()
	ana := &tester{t, c}
	// One person who has only played the first two plots of the mansion gets the third one.
	ana.send(map[string]any{"t": "hello", "name": "Ana", "token": token("a"), "plays": map[string]int{"crime": 1, "jantar": 1}})
	ana.wait("welcome", kind("welcome"))
	dial(t, url, code, "Bia", token("b")).wait("welcome", kind("welcome"))
	ana.send(map[string]any{"t": "character", "id": "atriz"})
	ana.wait("character", func(m map[string]any) bool {
		return m["t"] == "s" && strings.Contains(fmt.Sprint(m["players"]), "character:actress chose:true")
	})
	ana.send(map[string]any{"t": "choose", "id": "mansao"})
	ana.send(map[string]any{"t": "start"})
	start := ana.wait("start", kind("start"))
	if plot, _ := start["plot"].(map[string]any); start["scenario"] != "mansion" || plot["id"] != "will" {
		t.Fatalf("started %v in %v", plot["id"], start["scenario"])
	}
}
