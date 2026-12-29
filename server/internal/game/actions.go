package game

import "math"

// Action is something a person wants to do. Kind says what, and each action uses only its own fields.
type Action struct {
	Kind    string
	X, Y, Z float64
	Yaw     float64
	Run     bool
	Fall    bool
	ID      string
	Code    string
	Turn    int
	Label   string
}

// Handle runs an action. An invalid request is ignored or answered with a note.
func (g *Game) Handle(id int, a Action) {
	p := g.player(id)
	if p == nil || !p.connected {
		return
	}
	switch a.Kind {
	case "start":
		if id == g.host && g.telling == 0 {
			g.start()
		}
		return
	case "choose":
		g.choose(p, a.ID)
		return
	case "impostor":
		g.allowSaboteur(p, a.Turn != 0)
		return
	case "back", "again": // "again" comes from pages older than the lobby, where anybody could start the next match
		g.comeBack(p)
		return
	case "character":
		g.pickCharacter(p, a.ID)
		return
	}
	if g.phase != Playing {
		return
	}
	if g.meeting.active() {
		g.inMeeting(p, a)
		return
	}
	switch a.Kind {
	case "move":
		g.move(p, a)
	case "use":
		g.use(p, a.ID)
	case "release":
		if g.lever == p.id {
			g.dropLever()
		}
		g.buttonUp(p)
	case "unhide":
		g.leaveHide(p)
	case "drop":
		g.drop(p)
	case "sheet":
		g.wearSheet(p)
	case "prank":
		g.makePrank(p)
	case "noise":
		g.noise(p)
		g.tremor(p)
		g.shush(p)
		g.laugh(p, laughVoice)
	case "laugh":
		g.laugh(p, laughButton) // whoever has no microphone
	case "bang":
		g.bang(p)
	case "point":
		g.point(p, a)
	case "code":
		g.tryCode(p, a.Code)
		g.tryBill(p, a.Code)
	case "symbols":
		g.trySymbols(p, a.Code)
	case "seats":
		g.trySeats(p, a.Code)
	case "key":
		g.play(p, a.Turn)
	case "letter":
		g.readLetter(p, a.ID)
	case "vote":
		g.castVote(p, a.Code)
	case "turn":
		g.turn(p, a.Turn)
	case "ring":
		g.ring(p)
	case "pull":
		g.pull(p, a.Turn)
	case "gather":
		g.gather(p)
	case "leave":
		g.leavePanel(p)
	case "draft":
		g.sketch(p, a.Code)
	case "take":
		g.takeSeat(p)
	default:
		g.handleToy(p, a)
	}
}

func (g *Game) move(p *player, a Action) {
	if !p.free() || !finite(a.X, a.Z, a.Yaw) {
		return
	}
	if g.riding(p) {
		p.yaw = a.Yaw // the gurney does the walking
		return
	}
	next := g.house.settle(Vec{a.X, a.Z, p.pos.F})
	d := flat(p.pos, next)
	if d > p.budget || g.house.blocked(next, bodyRadius) || g.house.crosses(p.pos, next, Box.solid) {
		g.fix(p)
		return
	}
	if a.Fall && !p.fall {
		p.falls++
	}
	turn := turned(p.yaw, a.Yaw)
	p.budget -= d
	p.walked += d
	p.pos, p.yaw, p.run, p.fall = next, a.Yaw, a.Run, a.Fall
	if d > 0 {
		g.slip(p)
	}
	g.wobble(p, d, turn)
	if p.bell && int(p.walked) != int(p.walked-d) { // metre by metre, because measuring the house is expensive
		g.chime(p)
	}
}

func (g *Game) point(p *player, a Action) {
	if !finite(a.X, a.Y, a.Z) {
		return
	}
	label := []rune(a.Label)
	g.all(Event{Kind: "point", Who: p.id, F: p.pos.F, X: a.X, Y: a.Y, Z: a.Z, Text: string(label[:min(len(label), 40)])})
}

func finite(vs ...float64) bool {
	for _, v := range vs {
		if math.IsNaN(v) || math.IsInf(v, 0) || math.Abs(v) > 100 {
			return false
		}
	}
	return true
}

func (g *Game) use(p *player, id string) {
	o, ok := g.objects[id]
	if !ok || !p.free() || !g.near(p, id) {
		return
	}
	if g.riding(p) && o.Kind != kindRam {
		return
	}
	if p.panel != id && p.watch != id {
		g.leavePanel(p)
	}
	if p.holding && o.Kind != kindTable && o.Kind != kindGuest && o.Kind != kindDoor && o.Kind != kindHide && o.Kind != kindLift {
		g.note(p, "hands-full", "")
		return
	}
	if p.load && o.Kind != kindLoad && o.Kind != kindDoor && o.Kind != kindHide && o.Kind != kindLift {
		g.note(p, "hands-full", "")
		return
	}
	if id == g.plot.Letter && g.file.voting && !g.file.letter {
		g.to(p.id, Open{Kind: "letter"})
		return
	}
	switch o.Kind {
	case kindBook, kindLetter, kindMark, kindPoem:
		g.readPage(p, id)
	case kindClue:
		g.takeClue(p, id)
	case kindSafe:
		g.useSafe(p)
	case kindClock:
		g.useClock(p)
	case kindLever:
		g.useLever(p)
	case kindPanel:
		g.usePanel(p, id)
	case kindChest:
		g.useChest(p)
	case kindDoor:
		g.useDoor(p, id)
	case kindHide:
		g.enterHide(p, o)
	case kindCloset:
		g.useCloset(p, id)
	case kindFruit:
		g.takePeel(p)
	case kindSoup:
		g.useSoup(p)
	case kindSeats:
		g.useSeats(p)
	case kindDisc:
		g.useDisc(p)
	case kindPiano:
		g.usePiano(p)
	case kindTray:
		g.takeTray(p)
	case kindTable:
		g.serve(p)
	case kindItem:
		if isTorn(id) {
			g.takeTorn(p, id)
			return
		}
		g.takeItem(p, id)
	case kindBell:
		g.useBell(p)
	default:
		g.useToy(p, o)
	}
}

// near says whether the person can reach the object, with no wall or door in the way.
func (g *Game) near(p *player, id string) bool {
	o, ok := g.objects[id]
	at := o.pos()
	if o.Kind == kindNightDoor {
		at = g.handle(p, at)
	}
	return ok && dist(p.pos, at) <= reach && !g.house.crosses(p.pos, at, Box.wall)
}
