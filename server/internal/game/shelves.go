package game

import (
	"fmt"
	"slices"
	"strings"
)

// The dead archive: shelves on tracks, with room for a single aisle. Whoever is at the crank reads which files are wanted and
// opens one aisle, which closes another. The others go in and look for the right name among names that are almost the same.
// Whoever is in the aisle that closes comes out flat as paper.

const (
	puzzleShelves = "shelves"

	trackFrom  = 8.0 // the west side of the first shelf
	trackShelf = 0.6
	trackAisle = 1.5
	trackNorth = 1.5
	trackSouth = 6.0
	trackCount = 6
	aisles     = trackCount - 1
	aisleFirst = 3 // the one that is open at the start, and in the plots that do not use the shelves
	aisleFiles = 4

	shelfSlide = 0.9 // seconds
)

const (
	kindTrack  = "track-shelf"
	kindCrank  = "crank"
	kindFolder = "folder"
)

// Shelves is what is going on in the archive.
type Shelves struct {
	On    bool
	Aisle int
	To    int     // the aisle that is opening
	Slide float64 // seconds until it is open
	Want  []string
	Used  []string // every file that has been asked for
	Got   int
	Need  int
}

// folderNames are the patients of each aisle. The order inside the aisle changes in every match.
var folderNames = [aisles][aisleFiles]string{
	{"Adalberto Alta", "Adalberta Alta", "Adalgiso Alta", "Adalgisa Alta"},
	{"Dorival Dores", "Dorvalino Dores", "Doralina Dores", "Doralice Dores"},
	{"Genival Gesso", "Genivaldo Gesso", "Genivalda Gesso", "Genivaldo Gesso Filho"},
	{"Marilena Maca", "Marilene Maca", "Marileide Maca", "Marlene Maca"},
	{"Sinval Soro", "Sinvaldo Soro", "Sivaldo Soro", "Sirvaldo Soro"},
}

func trackID(i int, side string) string { return fmt.Sprintf("track-%d-%s", i, side) }

// isTrack tells the shelves that slide from the other boxes with an ID.
func isTrack(id string) bool { return strings.HasPrefix(id, "track-") }

// trackShelves are the shelves on tracks. All but the two at the ends are there twice, on each side of the open aisle.
func trackShelves() []Box {
	at := func(i int, side string) Box {
		x := trackFrom + trackShelf*float64(i)
		if side == "e" {
			x += trackAisle
		}
		b := item(kindTrack, x, trackNorth, x+trackShelf, trackSouth, 2.3)
		if i > 0 && i < trackCount-1 {
			b.ID = trackID(i, side)
		}
		return b
	}
	out := []Box{at(0, "w"), at(trackCount-1, "e")}
	for i := 1; i < trackCount-1; i++ {
		out = append(out, at(i, "w"), at(i, "e"))
	}
	return out
}

// shelvesAway are the boxes that are not there when this aisle is open.
func shelvesAway(aisle int) []string {
	var out []string
	for i := 1; i < trackCount-1; i++ {
		if i < aisle {
			out = append(out, trackID(i, "e"))
		} else {
			out = append(out, trackID(i, "w"))
		}
	}
	return out
}

// aisleArea is the floor of an aisle, from 1 to 5.
func aisleArea(aisle int) Area {
	x := trackFrom + trackShelf*float64(aisle)
	return Area{x, trackNorth, x + trackAisle, trackSouth}
}

func (d *draw) shelves() {
	t := &d.toys.Shelves
	t.On, t.Aisle, t.To, t.Need = true, aisleFirst, aisleFirst, 3
	if d.people > 3 {
		t.Need = 4
	}
	for a, names := range folderNames {
		area := aisleArea(a + 1)
		for i, n := range d.r.Perm(aisleFiles) {
			x, z := area.X1+0.04, 2.6+2.1*float64(i/2)
			if i%2 == 1 {
				x = area.X2 - 0.04
			}
			d.thing(slot(-1, x, 1.35, z), fmt.Sprintf("folder-%d-%d", a+1, i), kindFolder, "a ficha de "+names[n])
		}
	}
}

// folderAisle is the aisle where a file is.
func folderAisle(id string) int {
	var aisle, i int
	if _, err := fmt.Sscanf(id, "folder-%d-%d", &aisle, &i); err != nil {
		return 0
	}
	return aisle
}

// ask keeps the list of wanted files full: one for a pair, and two for more people, so that two aisles are needed at once.
func (g *Game) askFiles() {
	t := &g.toys.Shelves
	for len(t.Want) < min(t.Need-t.Got, 2, g.Connected()-1) {
		var able []string
		for _, o := range g.finds {
			a := folderAisle(o.ID)
			if o.Kind != kindFolder || a == t.Aisle || slices.Contains(t.Used, o.ID) || slices.ContainsFunc(t.Want, func(id string) bool { return folderAisle(id) == a }) {
				continue
			}
			able = append(able, o.ID)
		}
		if len(able) == 0 {
			return
		}
		id := pick(g.rng, able)
		t.Want, t.Used = append(t.Want, id), append(t.Used, id)
	}
}

func (g *Game) useCrank(p *player) {
	switch {
	case g.solvedNote(p, puzzleShelves):
		return
	case !g.canSolve(puzzleShelves):
		g.note(p, "shelves-early", "")
		return
	}
	g.askFiles()
	p.knows[puzzleShelves] = true
	g.open(p, kindCrank, Open{Size: aisles})
	g.showCrank()
}

func (g *Game) showCrank() {
	t := &g.toys.Shelves
	s := Show{Kind: kindCrank, Nums: []int{t.To, t.Got, t.Need}}
	for _, id := range t.Want {
		s.Names = append(s.Names, strings.TrimPrefix(g.objects[id].Label, "a ficha de "))
	}
	g.show(kindCrank, s)
}

func (g *Game) crank(p *player, way int) {
	t := &g.toys.Shelves
	if !g.handling(p, kindCrank) || t.Slide > 0 || way != 1 && way != -1 || t.Aisle+way < 1 || t.Aisle+way > aisles {
		return
	}
	g.touch(p)
	t.To, t.Slide = t.Aisle+way, shelfSlide
	area := aisleArea(t.Aisle)
	g.all(Event{Kind: "rolling", Who: p.id, Turn: t.To, F: -1, X: area.middle().X, Z: area.middle().Z})
	g.showCrank()
}

func (g *Game) tickShelves(dt float64) {
	t := &g.toys.Shelves
	if t.Slide <= 0 {
		return
	}
	if t.Slide -= dt; t.Slide > 0 {
		return
	}
	closed := aisleArea(t.Aisle)
	t.Slide, t.Aisle = 0, t.To
	for _, id := range shelvesAway(t.Aisle) {
		g.done.open[id] = true
	}
	for i := 1; i < trackCount-1; i++ {
		for _, side := range []string{"w", "e"} {
			if id := trackID(i, side); !slices.Contains(shelvesAway(t.Aisle), id) {
				delete(g.done.open, id)
			}
		}
	}
	// The shelf crosses the whole aisle: nobody who was in it is spared, wherever they stood.
	for _, p := range g.players {
		if p.connected && p.pos.F == -1 && p.closet == "" && p.hide == "" && closed.holds(p.pos) {
			g.flatten(p)
		}
	}
	if k := &g.killer; k.state == walking && k.pos.F == -1 && closed.holds(k.pos) {
		g.topple(nil)
	}
	g.rebuild()
	g.all(g.progress())
}

// flatten spits somebody out of an aisle that has closed, thin as a file.
func (g *Game) flatten(p *player) {
	z := trackSouth + 0.6
	if p.pos.Z < (trackNorth+trackSouth)/2 {
		z = trackNorth - 0.6
	}
	p.pos.Z = z
	p.mess++
	g.fix(p)
	g.reshape(p, shapeFlat, flatTime)
}

func (g *Game) takeFolder(p *player, id string) {
	t := &g.toys.Shelves
	if g.done.done[puzzleShelves] || !g.canSolve(puzzleShelves) || folderAisle(id) != t.Aisle || !aisleArea(t.Aisle).holds(p.pos) {
		return
	}
	if p.shape.Kind == shapeFlat {
		g.note(p, "flat-hands", "")
		return
	}
	g.done.idle = 0
	p.knows[puzzleShelves] = true
	name := strings.TrimPrefix(g.objects[id].Label, "a ficha de ")
	i := slices.Index(t.Want, id)
	if i < 0 {
		p.mess++
		g.all(Event{Kind: "file-wrong", Who: p.id, ID: id, Text: name, F: -1, X: p.pos.X, Z: p.pos.Z})
		if g.scenario.catches && !p.ail.ill() {
			g.sicken(p, illSneeze, illnessLasts/2)
			g.explain(p)
		}
		return
	}
	t.Want = slices.Delete(t.Want, i, i+1)
	t.Got++
	g.all(Event{Kind: "file-right", Who: p.id, ID: id, Text: name, Turn: t.Got, F: -1, X: p.pos.X, Z: p.pos.Z})
	if t.Got >= t.Need {
		actors := []*player{p}
		if q := g.at(kindCrank); q != nil && q != p {
			actors = append(actors, q)
		}
		g.solve(puzzleShelves, actors...)
		return
	}
	g.askFiles()
	g.showCrank()
	g.news()
}

func (g *Game) shelfThings() []ThingState {
	t := &g.toys.Shelves
	if !t.On {
		return nil
	}
	return []ThingState{{ID: kindCrank, F: -1, N: t.To}}
}
