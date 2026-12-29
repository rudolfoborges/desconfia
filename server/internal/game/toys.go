package game

import (
	"reflect"
	"slices"
)

// Toys holds the progress of the puzzles that have pieces of their own. Each one has its own file.
// Every field is exported, because a saved match takes this whole structure.
type Toys struct {
	Portrait Portrait
	Pet      Pet
	Load     Load
	Stamps   Stamps
	Candles  Candles
	Ghost    Ghost
	Dance    Dance
	Board    Board
	Order    Order
	Twins    Twins
	Socks    Socks
	Boiler   Boiler
	Wake     Wake
	Photo    Photo
	Lift     Lift
	Rescue   Rescue
	Melon    Melon
	Leak     Leak
	Helm     Helm
	Statue   Statue
	Glasses  Glasses
	Mirrors  Mirrors
	Karaoke  Karaoke
	Scent    Scent
	XRay     XRay
	Crane    Crane
	Customs  Customs
	Map      TornMap
	Sand     Sand
	Magnet   Magnet
	Refloat  Refloat
	Ram      Ram
	Scrawl   Scrawl
	Shelves  Shelves
	Surgery  Surgery
	Guinea   Guinea
	Hiccups  Hiccups
	Blend    Blend
	Airlock  Airlock
	Consult  Consult
	Tube     Tube
	Sleeper  Sleeper
	Mummy    Mummy
	Queue    Queue
	Jelly    Jelly
	Heart    Heart
	Laughter Laughter
}

func newToys() Toys {
	return Toys{
		Candles:  Candles{Left: map[string]float64{}, By: map[string]int{}},
		Board:    Board{Push: map[int]Push{}, X: boardCols - 0.5, Z: boardRows - 0.5, Over: -1},
		Twins:    Twins{Odd: map[string]bool{}, Signs: map[string]bool{}},
		Socks:    Socks{In: map[string]int{}, Paired: map[string]bool{}},
		Boiler:   Boiler{Weights: map[string]int{}, Open: map[string]bool{}},
		Dance:    Dance{Tile: -1},
		Melon:    Melon{Grudge: map[int]float64{}, Hits: map[int]int{}},
		Leak:     Leak{By: map[string]int{}},
		Statue:   Statue{From: map[int]Vec{}, Fair: map[int]bool{}},
		Mirrors:  Mirrors{Glare: map[int]float64{}, Hot: map[int]float64{}},
		Scent:    Scent{Level: map[int]int{}, Retch: map[int]float64{}},
		Crane:    Crane{Hold: map[string]int{}, Tired: map[string]float64{}},
		Customs:  Customs{Last: map[int]int{}, Heard: map[int]bool{}},
		Map:      TornMap{Seen: map[int][]string{}, Held: map[string]float64{}},
		Sand:     Sand{Wrong: map[int]int{}, Feet: map[int]Foot{}},
		Magnet:   Magnet{Told: map[int]int{}, Near: map[int]bool{}, Held: map[string]float64{}},
		Ram:      Ram{Crew: map[int]float64{}, Grudge: map[int]float64{}},
		Scrawl:   Scrawl{Seen: map[int]bool{}},
		Surgery:  Surgery{Hands: map[int]int{}, Calm: map[int]float64{}, Shook: map[int]int{}, Crew: map[int]bool{}},
		Guinea:   Guinea{Crew: map[int]bool{}},
		Hiccups:  Hiccups{Seen: map[int]float64{}, Gone: map[int]float64{}, Flops: map[int]int{}, Crew: map[int]bool{}},
		Blend:    Blend{Crew: map[int]bool{}},
		Airlock:  Airlock{Blame: map[int]int{}},
		Consult:  Consult{Read: map[int]bool{}, Mute: map[int]float64{}, Crew: map[int]bool{}},
		Tube:     Tube{Blame: map[int]int{}, Crew: map[int]bool{}},
		Sleeper:  Sleeper{Still: map[int]float64{}, Last: map[int]Vec{}, Crew: map[int]bool{}},
		Mummy:    Mummy{Blame: map[int]int{}, Crew: map[int]bool{}, Tied: map[int]float64{}},
		Queue:    Queue{Held: map[int]int{}, Loud: map[int]int{}, Quiet: map[int]float64{}, Blame: map[int]int{}, Crew: map[int]bool{}},
		Jelly:    Jelly{Up: map[int]Flier{}, Crew: map[int]bool{}},
		Heart:    Heart{Rest: map[int]float64{}, Blame: map[int]int{}, Crew: map[int]bool{}},
		Laughter: Laughter{Until: map[int]float64{}, Grave: map[int]float64{}, Crew: map[int]bool{}},
	}
}

// filled replaces the maps that came empty from the database with ones that can be written to.
func (t Toys) filled() Toys {
	t.Candles.Left, t.Candles.By, t.Board.Push = filled(t.Candles.Left), filled(t.Candles.By), filled(t.Board.Push)
	t.Twins.Odd, t.Twins.Signs = filled(t.Twins.Odd), filled(t.Twins.Signs)
	t.Socks.In, t.Socks.Paired = filled(t.Socks.In), filled(t.Socks.Paired)
	t.Boiler.Weights, t.Boiler.Open = filled(t.Boiler.Weights), filled(t.Boiler.Open)
	t.Melon.Grudge, t.Melon.Hits, t.Leak.By = filled(t.Melon.Grudge), filled(t.Melon.Hits), filled(t.Leak.By)
	t.Statue.From, t.Statue.Fair, t.Mirrors.Glare = filled(t.Statue.From), filled(t.Statue.Fair), filled(t.Mirrors.Glare)
	t.Scent.Level, t.Scent.Retch, t.Crane.Hold = filled(t.Scent.Level), filled(t.Scent.Retch), filled(t.Crane.Hold)
	t.Customs.Last, t.Customs.Heard = filled(t.Customs.Last), filled(t.Customs.Heard)
	t.Map.Seen, t.Map.Held, t.Sand.Wrong, t.Sand.Feet = filled(t.Map.Seen), filled(t.Map.Held), filled(t.Sand.Wrong), filled(t.Sand.Feet)
	t.Magnet.Told, t.Magnet.Near, t.Magnet.Held = filled(t.Magnet.Told), filled(t.Magnet.Near), filled(t.Magnet.Held)
	t.Mirrors.Hot, t.Crane.Tired = filled(t.Mirrors.Hot), filled(t.Crane.Tired)
	t.Ram.Crew, t.Ram.Grudge, t.Scrawl.Seen = filled(t.Ram.Crew), filled(t.Ram.Grudge), filled(t.Scrawl.Seen)
	t.Surgery.Hands, t.Surgery.Calm, t.Surgery.Shook, t.Surgery.Crew = filled(t.Surgery.Hands), filled(t.Surgery.Calm), filled(t.Surgery.Shook), filled(t.Surgery.Crew)
	t.Guinea.Crew, t.Blend.Crew, t.Airlock.Blame = filled(t.Guinea.Crew), filled(t.Blend.Crew), filled(t.Airlock.Blame)
	t.Hiccups.Seen, t.Hiccups.Gone, t.Hiccups.Flops, t.Hiccups.Crew = filled(t.Hiccups.Seen), filled(t.Hiccups.Gone), filled(t.Hiccups.Flops), filled(t.Hiccups.Crew)
	t.Consult.Read, t.Consult.Mute, t.Consult.Crew = filled(t.Consult.Read), filled(t.Consult.Mute), filled(t.Consult.Crew)
	t.Tube.Blame, t.Tube.Crew = filled(t.Tube.Blame), filled(t.Tube.Crew)
	t.Sleeper.Still, t.Sleeper.Last, t.Sleeper.Crew = filled(t.Sleeper.Still), filled(t.Sleeper.Last), filled(t.Sleeper.Crew)
	t.Mummy.Blame, t.Mummy.Crew, t.Mummy.Tied = filled(t.Mummy.Blame), filled(t.Mummy.Crew), filled(t.Mummy.Tied)
	t.Queue.Held, t.Queue.Loud, t.Queue.Quiet = filled(t.Queue.Held), filled(t.Queue.Loud), filled(t.Queue.Quiet)
	t.Queue.Blame, t.Queue.Crew = filled(t.Queue.Blame), filled(t.Queue.Crew)
	t.Jelly.Up, t.Jelly.Crew = filled(t.Jelly.Up), filled(t.Jelly.Crew)
	t.Heart.Rest, t.Heart.Blame, t.Heart.Crew = filled(t.Heart.Rest), filled(t.Heart.Blame), filled(t.Heart.Crew)
	t.Laughter.Until, t.Laughter.Grave, t.Laughter.Crew = filled(t.Laughter.Until), filled(t.Laughter.Grave), filled(t.Laughter.Crew)
	return t
}

// The objects of the newer puzzles. One of a kind has its kind as ID.
const (
	kindLocket  = "locket"
	kindEasel   = "easel"
	kindPet     = "animal"
	kindLoad    = "coffin"
	kindStand   = "bier"
	kindStamp   = "stamp"
	kindNotary  = "notary"
	kindCandle  = "candle"
	kindBall    = "ball"
	kindAlbum   = "album"
	kindSteps   = "grimoire"
	kindTile    = "tile"
	kindBoard   = "board"
	kindPhone   = "telephone"
	kindCounter = "plating"
	kindGuest   = "lodger"
	kindSign    = "sign"
	kindBuzzer  = "buzzer"
	kindDecor   = "ornament"
	kindWasher  = "washer"
	kindBoiler  = "boiler"
	kindHeater  = "heater"
	kindKeys    = "key-rack"
	kindCamera  = "camera"
	kindMark2   = "pose"
	kindTill    = "till"
	kindLift    = "elevator"

	kindSearchlight = "searchlight"
	kindLauncher    = "launcher"
	kindMelon       = "melon"
	kindDrain       = "drain"
	kindHole        = "hole"
	kindPump        = "pump"
	kindHelm        = "helm"

	kindDiva     = "diva"
	kindTower    = "glass-tower"
	kindLamp     = "stage-lamp"
	kindHatch    = "hatch"
	kindPrompter = "prompter"
	kindKaraoke  = "karaoke"

	kindStash   = "stash"
	kindBelt    = "belt"
	kindScanner = "scanner"
	kindCrane   = "crane"
	kindChute   = "chute"
	kindRadio   = "radio"
	kindHotline = "hotline"

	kindMapTable    = "map-table"
	kindSand        = "sand"
	kindSpringboard = "springboard"
	kindCompass     = "compass"
	kindMotor       = "motor"
	kindPipe        = "pipe"
	kindTide        = "tide"
)

// Show is what the open panel shows now, only for the people at it. What each field means depends on the panel.
type Show struct {
	Kind  string
	Nums  []int
	Names []string
	Text  string
}

// ThingState is a piece that moves or changes its looks during the match, and that the whole house sees.
type ThingState struct {
	ID   string
	F    int
	X, Z float64
	Yaw  float64
	N    int // depends on the piece: lit, open, how many hands
}

// solvedNote says that the puzzle has already been solved.
func (g *Game) solvedNote(p *player, puzzle string) bool {
	if g.done.done[puzzle] {
		g.note(p, "ready-"+puzzle, "")
	}
	return g.done.done[puzzle]
}

// useToy handles the objects of the newer puzzles.
func (g *Game) useToy(p *player, o Object) {
	switch o.Kind {
	case kindLocket:
		g.useLocket(p)
	case kindEasel:
		g.useEasel(p)
	case kindPet:
		g.catchPet(p)
	case kindLoad:
		g.grab(p)
	case kindStamp:
		g.stamp(p, o.ID)
	case kindNotary:
		g.deliverPaper(p)
	case kindCandle:
		g.light(p, o.ID)
	case kindBall:
		g.useBall(p)
	case kindAlbum:
		g.useAlbum(p)
	case kindSteps:
		g.useSteps(p)
	case kindBoard:
		g.useBoard(p)
	case kindPhone:
		g.usePhone(p)
	case kindCounter:
		g.useCounter(p)
	case kindGuest:
		g.knock(p, o.ID)
	case kindSign:
		g.hangSign(p, o.ID)
	case kindBuzzer:
		g.compare(p)
	case kindWasher:
		g.useWasher(p, o.ID)
	case kindBoiler:
		g.useBoiler(p)
	case kindHeater:
		g.useHeater(p, o.ID)
	case kindKeys:
		g.useKeys(p)
	case kindCamera:
		g.useCamera(p)
	case kindTill:
		g.useTill(p)
	case kindLift:
		g.useLift(p, o.F)
	case kindSearchlight:
		g.useSearchlight(p)
	case kindLauncher:
		g.useLauncher(p)
	case kindPump:
		g.usePump(p)
	case kindHelm:
		g.useHelm(p)
	case kindDiva:
		g.useDiva(p)
	case kindTower:
		g.stack(p, 2) // nobody saw it there, so the glass falls from where it is now
	case kindPrompter:
		g.usePrompter(p)
	case kindKaraoke:
		g.useKaraoke(p)
	case kindStash:
		g.openStash(p, o.ID)
	case kindBelt:
		g.pullBag(p, 0)
	case kindScanner:
		g.useScanner(p)
	case kindCrane:
		g.useCrane(p, o.ID)
	case kindRadio:
		g.useRadio(p)
	case kindHotline:
		g.useHotline(p, o.ID)
	case kindMapTable:
		g.useMapTable(p)
	case kindSpringboard:
		g.useSpringboard(p)
	case kindCompass:
		g.useCompass(p)
	case kindMotor:
		g.useMotor(p)
	case kindTide:
		g.useTide(p)
	case kindRam:
		g.useRam(p)
	case kindClutter:
		g.useClutter(p, o.ID)
	case kindBottles:
		g.useBottles(p)
	case kindCrank:
		g.useCrank(p)
	case kindFolder:
		g.takeFolder(p, o.ID)
	case kindDummy:
		g.useDummy(p)
	case kindSurgeryLamp:
		g.useSurgeryLamp(p, o.ID)
	case kindVials:
		g.useVials(p)
	case kindVialChart:
		g.useVialChart(p)
	case kindHiccups:
		g.scare(p)
	case kindScanDesk:
		g.useScanDesk(p)
	case kindDish:
		g.useDish(p, o.ID)
	case kindMicro:
		g.useMicro(p)
	case kindAirlock:
		g.useAirlock(p)
	case kindAirlockLever:
		g.pullAirlock(p)
	case kindChair:
		g.useChair(p, o.ID)
	case kindFile:
		g.useFile(p)
	case kindConsult:
		g.useConsult(p)
	case kindTubeStation:
		g.useStation(p)
	case kindTubeSwitch:
		g.useSwitch(p, o.ID)
	case kindNightDoor:
		g.useNightDoor(p, o.ID)
	case kindSleeper:
		g.useSleeper(p)
	case kindBandage:
		g.useBandage(p, o.ID)
	case kindMummy:
		g.useMummy(p)
	case kindTicketMachine:
		g.useTicketMachine(p)
	case kindTicketWindow:
		g.useTicketWindow(p)
	case kindJelly:
		g.useJelly(p, o.ID)
	case kindHeart:
		g.useHeart(p)
	case kindHeartDummy:
		g.useHeartDummy(p)
	case kindLaughMeter:
		g.useLaughMeter(p)
	}
}

// handleToy handles the actions of the newer panels.
func (g *Game) handleToy(p *player, a Action) {
	switch a.Kind {
	case "face":
		g.tryFace(p, a.Code)
	case "ask":
		g.ask(p, a.Turn)
	case "accuse-ghost":
		g.nameGhost(p, a.Turn)
	case "push":
		g.push(p, a.X, a.Z)
	case "dish":
		g.assemble(p, a.Code)
	case "pair":
		g.pair(p)
	case "snap":
		g.snap(p)
	case "ride":
		g.ride(p, a.Turn)
	case "steer":
		g.steer(p, a.Turn)
	case "stack":
		g.stack(p, a.X)
	case "sing":
		g.sing(p, a.Turn)
	case "bag":
		g.pullBag(p, a.Turn)
	case "answer":
		g.answerCall(p, a.Turn)
	case "lay":
		g.layPiece(p, a.Turn)
	case "bottle":
		g.takeBottle(p, a.Turn)
	case "crank":
		g.crank(p, a.Turn)
	case "tweezers":
		g.tweezers(p, a.X, a.Y)
	case "sip":
		g.sip(p, a.Turn)
	case "label":
		g.labelVial(p, a.Turn)
	case "check":
		g.checkVials(p)
	case "diagnose":
		g.diagnose(p, a.Turn)
	case "mime":
		g.mime(p, a.Turn)
	}
}

// tickToys moves the pieces along with time.
func (g *Game) tickToys(dt float64) {
	g.runPet(dt)
	g.haul(dt)
	g.burn(dt)
	g.followDance(dt)
	g.slidePointer(dt)
	g.holdPressure(dt)
	g.waitCall(dt)
	g.runLift(dt)
	g.tickRescue(dt)
	g.tickMelon(dt)
	g.tickLeak(dt)
	g.tickHelm(dt)
	g.tickStatue(dt)
	g.tickGlasses(dt)
	g.tickMirrors(dt)
	g.tickKaraoke(dt)
	g.tickScent(dt)
	g.tickXRay(dt)
	g.tickCrane(dt)
	g.tickCustoms(dt)
	g.tickMap(dt)
	g.tickSand(dt)
	g.tickMagnet(dt)
	g.tickRefloat(dt)
	g.tickRam(dt)
	g.tickScrawl(dt)
	g.tickShelves(dt)
	g.tickSurgery(dt)
	g.tickGuinea(dt)
	g.tickHiccups(dt)
	g.tickAirlock(dt)
	g.tickConsult(dt)
	g.tickTube(dt)
	g.tickSleeper(dt)
	g.tickMummy(dt)
	g.tickQueue(dt)
	g.tickJelly(dt)
	g.tickHeart(dt)
	g.tickLaughter(dt)
}

// buttonUp is somebody letting go of what only works while it is held.
func (g *Game) buttonUp(p *player) {
	g.toss(p)
	if p.id == g.saboteur {
		g.stopPrank()
	}
	if g.toys.Leak.Pump == p.id {
		g.toys.Leak.Pump = 0
	}
	g.toys.Crane.letGo(p.id)
	delete(g.toys.Surgery.Hands, p.id)
}

// leaveToy clears what depended on the person being at the panel.
func (g *Game) leaveToy(kind string, id int) {
	switch kind {
	case kindLocket:
		g.toys.Portrait.Face = nil
		g.redrawn(kindLocket)
	case kindSteps:
		g.stopDance()
	case kindBoard:
		delete(g.toys.Board.Push, id)
	case kindPhone:
		g.hangUp()
	case kindKeys:
		g.toys.Wake.Room = ""
	case kindHelm:
		g.toys.Helm.Wheel = 0
	}
}

// things is how each piece looks now. Nothing here can be a secret.
func (g *Game) things() []ThingState {
	var list []ThingState
	t := &g.toys
	if len(t.Pet.Stops) > 0 && !g.done.done[puzzlePet] {
		list = append(list, ThingState{kindPet, t.Pet.Pos.F, round2(t.Pet.Pos.X), round2(t.Pet.Pos.Z), round2(t.Pet.Yaw), t.Pet.mood()})
	}
	if t.Load.On {
		list = append(list, ThingState{kindLoad, t.Load.At.F, round2(t.Load.At.X), round2(t.Load.At.Z), round2(t.Load.Yaw), int(t.Load.Shake * 100)})
	}
	for _, o := range g.finds {
		if o.Kind == kindCandle && t.Candles.Left[o.ID] > 0 {
			list = append(list, ThingState{ID: o.ID, N: 1 + int(9*t.Candles.Left[o.ID]/t.Candles.Burn)})
		}
	}
	if hands := g.touching(); hands > 0 {
		list = append(list, ThingState{ID: kindBoard, X: round2(t.Board.X), Z: round2(t.Board.Z), N: hands})
	}
	for _, o := range g.plot.Objects {
		if t.Twins.Signs[o.ID] || t.Boiler.Open[o.ID] || t.Socks.Paired[o.ID] || o.Kind == kindWasher && g.at(o.ID) != nil {
			list = append(list, ThingState{ID: o.ID, N: 1})
		}
	}
	if g.scenario.lift != nil {
		n := 1 // open
		if t.Lift.Moving {
			n = 0
		}
		list = append(list, ThingState{ID: kindLift, F: t.Lift.At, N: n, X: float64(t.Lift.To)})
	}
	return slices.Concat(list, g.rescueThings(), g.melonThings(), g.leakThings(), g.helmThings(),
		g.statueThings(), g.glassThings(), g.mirrorThings(), g.karaokeThings(),
		g.xrayThings(), g.craneThings(), g.customsThings(),
		g.mapThings(), g.sandThings(), g.magnetThings(),
		g.ramThings(), g.scrawlThings(), g.shelfThings(), g.surgeryThings(),
		g.guineaThings(), g.hiccupThings(), g.blendThings(), g.airlockThings(),
		g.consultThings(), g.tubeThings(), g.sleeperThings(), g.mummyThings(),
		g.queueThings(), g.jellyThings(), g.heartThings(), g.laughThings())
}

// layToys places the pieces that move, after the house was rebuilt.
func (g *Game) layToys() {
	if _, ok := g.objects[kindPet]; ok {
		g.layPet()
	}
	if _, ok := g.objects[kindLoad]; ok {
		g.layLoad()
	}
	g.layMap()
	g.layRam()
	g.layHiccups()
	g.layChairs()
	g.laySleeper()
	g.layBandages()
	g.layJelly()
	g.layHeart()
	for _, id := range g.toys.Magnet.In {
		delete(g.objects, id)
	}
}

// clone copies a structure that only has exported fields, with its maps and lists.
func clone[T any](v T) T { return cloned(reflect.ValueOf(v)).Interface().(T) }

func cloned(v reflect.Value) reflect.Value {
	out := reflect.New(v.Type()).Elem()
	out.Set(v)
	switch v.Kind() {
	case reflect.Struct:
		for i := range v.NumField() {
			out.Field(i).Set(cloned(v.Field(i)))
		}
	case reflect.Slice:
		if !v.IsNil() {
			out.Set(reflect.MakeSlice(v.Type(), v.Len(), v.Len()))
			for i := range v.Len() {
				out.Index(i).Set(cloned(v.Index(i)))
			}
		}
	case reflect.Map:
		if !v.IsNil() {
			out.Set(reflect.MakeMap(v.Type()))
			for _, k := range v.MapKeys() {
				out.SetMapIndex(k, cloned(v.MapIndex(k)))
			}
		}
	}
	return out
}
