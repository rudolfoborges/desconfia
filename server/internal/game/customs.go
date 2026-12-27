package game

import (
	"fmt"
	"math"
	"slices"
)

// The customs: the inspector calls one person at a time, each time on a different phone, and asks things that have no
// right answer. The group makes them up. Later he asks somebody else the same thing, and the answer has to be the same.
// A contradiction makes him start over, in triplicate. With a saboteur in the match, he forgives one.

const (
	puzzleCustoms = "customs"

	callRing   = 20.0 // seconds to get to the phone
	callThink  = 10.0 // to make something up
	callRecall = 8.0  // to say the same
	callGap    = 2.0  // between one call and the next
	callAgain  = 7.0  // before he starts over
	callNear   = 7.0  // meters, walking: the phone is not right there
	callFar    = 48.0 // nor on the other end of the ship
	lies       = 3    // questions in each round
)

// customsScript is which question comes in each call. The second time a question shows up, he is checking.
var customsScript = []int{0, 1, 0, 2, 1, 2}

type Customs struct {
	On      bool
	Step    int
	Phone   string // the one that rings, or where somebody is talking
	Who     int    // who he wants to talk to
	Talking bool
	Left    float64 // to pick up, to answer or to the next call
	Asked   []int   // indexes in inquiries
	Said    []int   // what was answered the first time
	By      []int   // and by whom
	Order   []int   // the options, shuffled
	Slips   int
	Calls   int
	Last    map[int]int // the number of the last call of each person
	Heard   map[int]bool
}

type inquiry struct {
	text    string
	options [4]string
}

func (g *Game) useRadio(p *player) {
	t := &g.toys.Customs
	switch {
	case g.solvedNote(p, puzzleCustoms):
	case !g.canSolve(puzzleCustoms):
		g.note(p, "customs-early", "")
	case t.On:
		g.note(p, "customs-wait", "")
	default:
		t.On = true
		p.knows[puzzleCustoms] = true
		g.newRound(callGap)
		g.done.idle = 0
		at := g.objects[kindRadio]
		g.all(Event{Kind: "radio", Who: p.id, ID: kindRadio, F: at.F, X: at.X, Z: at.Z})
	}
}

// newRound draws questions that were not in the round before.
func (g *Game) newRound(wait float64) {
	t := &g.toys.Customs
	var fresh []int
	for _, i := range g.rng.Perm(len(inquiries)) {
		if !slices.Contains(t.Asked, i) {
			fresh = append(fresh, i)
		}
	}
	t.Asked, t.Said, t.By = fresh[:lies], make([]int, lies), make([]int, lies)
	t.Step, t.Slips, t.Left = 0, 0, wait
	t.hang()
}

func (t *Customs) hang() { t.Phone, t.Who, t.Talking = "", 0, false }

// checking says if he already asked this question in this round.
func (t *Customs) checking() bool { return slices.Index(customsScript, customsScript[t.Step]) < t.Step }

func (g *Game) hotlines() []string {
	var ids []string
	for _, o := range g.plot.Objects {
		if o.Kind == kindHotline {
			ids = append(ids, o.ID)
		}
	}
	return ids
}

// dial calls who has been quiet for longer. When he is checking, never the person who answered the first time.
func (g *Game) dial() {
	t := &g.toys.Customs
	q := customsScript[t.Step]
	var to *player
	for _, p := range g.players {
		if !p.free() || t.checking() && t.By[q] == p.id {
			continue
		}
		if to == nil || t.Last[p.id] < t.Last[to.id] {
			to = p
		}
	}
	if to == nil {
		t.Left = callGap // everybody is busy hiding or locked up
		return
	}
	phones := g.hotlines()
	var near []string
	best, least := phones[0], math.Inf(1) // even for who has no way to any of them
	for _, id := range phones {
		far := g.walkTo(id, to.pos)
		if far >= callNear && far <= callFar {
			near = append(near, id)
		}
		if far < least {
			best, least = id, far
		}
	}
	if len(near) > 0 {
		best = pick(g.rng, near)
	}
	t.Calls++
	t.Last[to.id] = t.Calls
	t.Phone, t.Who, t.Talking, t.Left = best, to.id, false, callRing
	at := g.objects[best]
	g.all(Event{Kind: "ringing", Who: to.id, ID: best, F: at.F, X: at.X, Z: at.Z, Turn: t.Step + 1})
}

func (g *Game) useHotline(p *player, id string) {
	t := &g.toys.Customs
	switch {
	case g.solvedNote(p, puzzleCustoms):
	case !g.canSolve(puzzleCustoms):
		g.note(p, "customs-early", "")
	case !t.On:
		g.note(p, "customs-off", "")
	case t.Phone != id:
		g.note(p, "customs-busy", "")
	case p.id == t.Who:
		if !t.Talking {
			t.Talking, t.Left, t.Order = true, callThink, g.rng.Perm(4)
			if t.checking() {
				t.Left = callRecall
			}
		}
		p.knows[puzzleCustoms] = true
		g.done.idle = 0
		g.open(p, id, Open{})
		g.showInquiry()
	case t.Talking && g.at(id) != nil:
		g.open(p, id, Open{}) // listening in
		g.showInquiry()
	default:
		g.note(p, "customs-other", "")
	}
}

// showInquiry goes only to who is on the phone and to who listens in.
func (g *Game) showInquiry() {
	t := &g.toys.Customs
	q := inquiries[t.Asked[customsScript[t.Step]]]
	again := 0
	if t.checking() {
		again = 1
	}
	s := Show{Kind: kindHotline, Text: q.text, Nums: []int{t.Step, len(customsScript), int(math.Ceil(10 * t.Left)), again}}
	for _, i := range t.Order {
		s.Names = append(s.Names, q.options[i])
	}
	g.show(t.Phone, s)
}

func (g *Game) answerCall(p *player, option int) {
	t := &g.toys.Customs
	if !t.Talking || p.id != t.Who || !g.handling(p, t.Phone) || option < 0 || option >= len(t.Order) {
		return
	}
	g.done.idle = 0
	q, said := customsScript[t.Step], t.Order[option]
	if !t.checking() {
		t.Said[q], t.By[q] = said, p.id
		g.fileAnswer(p)
		return
	}
	if said != t.Said[q] {
		g.contradict(p, inquiries[t.Asked[q]].options[said])
		return
	}
	g.fileAnswer(p)
}

// fileAnswer files the answer and goes on.
func (g *Game) fileAnswer(p *player) {
	t := &g.toys.Customs
	g.endCall("stamped", p, "")
	if t.Step++; t.Step == len(customsScript) {
		t.On = false
		actors := []*player{p}
		for id := range t.Heard {
			actors = append(actors, g.player(id))
		}
		g.solve(puzzleCustoms, actors...)
	}
}

// endCall hangs up. Who was listening goes too.
func (g *Game) endCall(kind string, p *player, why string) {
	t := &g.toys.Customs
	at := g.objects[t.Phone]
	e := Event{Kind: kind, Who: p.id, ID: t.Phone, F: at.F, X: at.X, Z: at.Z, Turn: t.Step + 1, Text: why}
	if kind == "stamped" {
		t.Heard[p.id] = true
	}
	g.release(t.Phone)
	t.hang()
	t.Left = callGap
	g.all(e)
}

// contradict reads both answers aloud, so the group knows who said what.
func (g *Game) contradict(p *player, said string) {
	t := &g.toys.Customs
	q := customsScript[t.Step]
	first := inquiries[t.Asked[q]]
	p.mess++
	t.Slips++
	id, at, by := t.Phone, g.objects[t.Phone], t.By[q]
	g.endCall("hangup", p, "busted") // the page keeps quiet about this one, because the next says it all
	g.all(Event{Kind: "busted", Who: p.id, ID: id, F: at.F, X: at.X, Z: at.Z, Turn: by, Text: fmt.Sprintf("%s|%s|%s", first.text, first.options[t.Said[q]], said)})
	if t.Slips <= g.forgiven() {
		if t.Step++; t.Step == len(customsScript) { // the very last one: he checks it again, with somebody else
			t.Step--
		}
		return
	}
	for _, q := range g.players {
		g.note(q, "customs-copies", "")
	}
	g.newRound(callAgain)
}

// forgiven is how many contradictions he lets go in a round.
func (g *Game) forgiven() int {
	if g.saboteur != 0 {
		return 1
	}
	return 0
}

func (g *Game) tickCustoms(dt float64) {
	t := &g.toys.Customs
	if !t.On || g.done.done[puzzleCustoms] {
		return
	}
	to := g.player(t.Who)
	switch {
	case t.Talking && (to == nil || g.at(t.Phone) != to): // hung up in the inspector's face
		g.lost("hangup")
	case t.Talking:
		if t.Left -= dt; t.Left > 0 {
			return
		}
		if t.checking() {
			g.contradict(to, "…")
			return
		}
		g.endCall("hangup", to, "")
	case g.killer.state != resting: // nobody answers the phone with the killer aboard
		if t.Phone != "" {
			t.hang()
			t.Left = callGap
		}
	case t.Phone == "":
		if t.Left -= dt; t.Left <= 0 {
			g.dial()
		}
	default:
		if t.Left -= dt; t.Left <= 0 || to == nil || !to.free() {
			g.lost("unanswered")
		}
	}
}

// lost is a call that nobody finished. He tries the same question with somebody else.
func (g *Game) lost(kind string) {
	t := &g.toys.Customs
	at := g.objects[t.Phone]
	e := Event{Kind: kind, Who: t.Who, ID: t.Phone, F: at.F, X: at.X, Z: at.Z, Turn: t.Step + 1}
	g.release(t.Phone)
	t.hang()
	t.Left = callGap
	g.all(e)
}

func (g *Game) customsThings() []ThingState {
	t := &g.toys.Customs
	if !t.On {
		return nil
	}
	list := []ThingState{{ID: kindRadio, N: t.Step + 1, X: float64(t.Slips)}}
	if t.Phone != "" {
		n := 1
		if t.Talking {
			n = 2
		}
		list = append(list, ThingState{ID: t.Phone, N: n, X: float64(t.Who), Z: math.Ceil(t.Left)})
	}
	return list
}
