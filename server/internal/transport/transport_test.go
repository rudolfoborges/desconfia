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
	c, _, err := websocket.Dial(t.Context(), "ws"+strings.TrimPrefix(base, "http")+"/ws?sala="+code, nil)
	if err != nil {
		t.Fatal(err)
	}
	c.SetReadLimit(1 << 20)
	t.Cleanup(func() { c.CloseNow() })
	p := &tester{t, c}
	p.send(map[string]any{"t": "hello", "name": name, "token": token})
	return p
}

func (p *tester) send(v any) {
	p.t.Helper()
	b, _ := json.Marshal(v)
	if err := p.conn.Write(p.t.Context(), websocket.MessageText, b); err != nil {
		p.t.Fatal(err)
	}
}

// wait lê até achar a mensagem pedida.
func (p *tester) wait(what string, ok func(m map[string]any) bool) map[string]any {
	p.t.Helper()
	ctx, cancel := context.WithTimeout(p.t.Context(), 5*time.Second)
	defer cancel()
	for {
		_, b, err := p.conn.Read(ctx)
		if err != nil {
			p.t.Fatalf("esperando %s: %v", what, err)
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

// Quem entra na chamada precisa saber por onde ligar; lista vazia ainda precisa ser lista.
func TestVoiceServersReachTheBrowser(t *testing.T) {
	for want, ice := range map[string][]string{`{"ice":[]}`: nil, `{"ice":["stun:exemplo:3478"]}`: {"stun:exemplo:3478"}} {
		rec := httptest.NewRecorder()
		NewHandler(rooms.NewHub(game.Default, nil), Options{WebDir: t.TempDir(), ICE: ice}).ServeHTTP(rec, httptest.NewRequest("GET", "/api/voz", nil))
		if got := strings.TrimSpace(rec.Body.String()); got != want {
			t.Errorf("veio %s, esperado %s", got, want)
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
		t.Fatalf("código %q", out.Code)
	}
	return srv.URL, out.Code
}

func token(c string) string { return strings.Repeat(c, 20) }

func TestJoinPlayAndComeBack(t *testing.T) {
	url, code := newServer(t)
	ana := dial(t, url, strings.ToLower(code), "Ana", token("a"))
	hi := ana.wait("boas-vindas", kind("welcome"))
	if s, _ := hi["scenario"].(map[string]any); s["id"] != "" || hi["phase"] != "lobby" {
		t.Fatalf("a sala nasceu em %v, %v", hi["scenario"], hi["phase"])
	}
	bia := dial(t, url, code, "Bia", token("b"))
	you := bia.wait("boas-vindas", kind("welcome"))["you"]

	bia.send(map[string]any{"t": "choose", "id": "mansao"}) // only Ana, who created the room, picks the place
	ana.send(map[string]any{"t": "choose", "id": "hotel"})
	if v := bia.wait("lugares", func(m map[string]any) bool { return m["t"] == "venues" && m["pick"] != "" }); v["pick"] != "hotel" || len(v["list"].([]any)) != len(game.Scenarios) {
		t.Fatalf("lugares %v", v)
	}
	bia.send(map[string]any{"t": "start"}) // and only she starts the match
	bia.send(map[string]any{"t": "character", "id": "chef"})
	still := ana.wait("escolha", func(m map[string]any) bool {
		return m["t"] == "start" || m["t"] == "s" && strings.Contains(fmt.Sprint(m["players"]), "character:chef chose:true")
	})
	if still["t"] == "start" {
		t.Fatal("quem não criou a sala começou a partida")
	}
	ana.send(map[string]any{"t": "start"})
	ana.wait("início", kind("start"))
	first := bia.wait("início", kind("start"))
	if h, _ := first["house"].(map[string]any); first["scenario"] != "hotel" || len(h["boxes"].([]any)) == 0 {
		t.Fatalf("a partida começou em %v", first["scenario"])
	}

	bia.conn.CloseNow()
	ana.wait("pausa", func(m map[string]any) bool { return m["t"] == "s" && m["paused"] == true })
	back := dial(t, url, code, "Bia", token("b"))
	if got := back.wait("volta", kind("welcome"))["you"]; got != you {
		t.Fatalf("voltou como %v, era %v", got, you)
	}
	ana.wait("retomada", func(m map[string]any) bool { return m["t"] == "s" && m["paused"] == false })
}

func TestFullAndMissingRooms(t *testing.T) {
	url, code := newServer(t)
	for i := range game.MaxPlayers {
		c := string(rune('a' + i))
		dial(t, url, code, c, token(c)).wait("boas-vindas", kind("welcome"))
	}
	dial(t, url, code, "z", token("z")).wait("sala cheia", kind("full"))
	dial(t, url, "ZZZZZ", "e", token("e")).wait("sala inexistente", kind("gone"))
}

func TestCreateChoosesScenario(t *testing.T) {
	url, _ := newServer(t)
	for id, want := range map[string]int{"mansao": http.StatusOK, "lua": http.StatusBadRequest} {
		res, err := http.Post(url+"/api/rooms?cenario="+id, "", nil)
		if err != nil {
			t.Fatal(err)
		}
		res.Body.Close()
		if res.StatusCode != want {
			t.Errorf("%s: %d, esperava %d", id, res.StatusCode, want)
		}
	}
}

func TestVoiceSignalsReachOnlyTheOther(t *testing.T) {
	url, code := newServer(t)
	people := map[string]*tester{}
	ids := map[string]any{}
	for _, c := range []string{"a", "b", "c"} {
		people[c] = dial(t, url, code, c, token(c))
		ids[c] = people[c].wait("boas-vindas", kind("welcome"))["you"]
	}
	long := strings.Repeat("v=0 ", 2000)
	people["a"].send(map[string]any{"t": "signal", "to": ids["b"], "data": long})
	if m := people["b"].wait("recado", kind("signal")); m["from"] != ids["a"] || m["data"] != long {
		t.Fatalf("recado trocado: de %v", m["from"])
	}
	people["c"].send(map[string]any{"t": "signal", "to": ids["c"], "data": "para mim"})
	people["a"].send(map[string]any{"t": "signal", "to": 99, "data": "para ninguém"})
	states := 0
	people["c"].wait("três retratos sem recado", func(m map[string]any) bool {
		if m["t"] == "signal" {
			t.Fatal("o recado chegou a quem não devia")
		}
		if m["t"] == "s" {
			states++
		}
		return states == 3
	})
}

// A página publicada fica em outro endereço, e só ela pode usar a API de lá.
func TestOnlyKnownPagesUseTheAPI(t *testing.T) {
	srv := httptest.NewServer(NewHandler(rooms.NewHub(game.Default, nil), Options{WebDir: t.TempDir(), Origins: []string{"jogo.exemplo.com"}}))
	defer srv.Close()
	for origin, ok := range map[string]bool{"https://jogo.exemplo.com": true, "https://outro.exemplo.com": false} {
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
		c, _, err := websocket.Dial(t.Context(), "ws"+strings.TrimPrefix(srv.URL, "http")+"/ws?sala=AAAAA", &websocket.DialOptions{HTTPHeader: http.Header{"Origin": {origin}}})
		if (err == nil) != ok {
			t.Errorf("%s: ligação %v", origin, err)
		}
		if c != nil {
			c.CloseNow()
		}
	}
}
