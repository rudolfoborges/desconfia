package game

// The soup in the cauldron: whoever drinks it gets an effect that everybody sees and hears, for half a minute.

const (
	soupLasts = 30.0
	hicMin    = 3.0 // seconds between one hiccup and the next
	hicMax    = 5.5
)

// The effects. The browser draws each one, and the butler's line is "hint-soup-<effect>".
const (
	soupThin = "thin"   // thin body and voice
	soupHead = "head"   // giant head
	soupHic  = "hiccup" // hiccups and jumps
)

var soups = []string{soupThin, soupHead, soupHic}

type soup struct {
	taste string // the current effect, or empty
	last  string // the previous one, so as not to repeat it
	left  float64
	hic   float64 // time left until the next hiccup
}

func (g *Game) drink(p *player) {
	if p.taste != "" {
		g.note(p, "soup-calm", "")
		return
	}
	p.sips++
	g.pour(p)
}

// pour serves a sip, whether the person wanted it or not.
func (g *Game) pour(p *player) {
	var menu []string
	for _, s := range soups {
		if s != p.last {
			menu = append(menu, s)
		}
	}
	taste := menu[g.rng.IntN(len(menu))]
	p.soup = soup{taste: taste, last: taste, left: soupLasts, hic: hicMin}
	g.all(Event{Kind: "soup", Who: p.id, ID: taste})
	g.note(p, "soup-"+taste, "")
}

// digest wears the effect off. A hiccup is a noise too, and in a hiding place the killer hears it.
func (g *Game) digest(dt float64) {
	for _, p := range g.players {
		if p.taste == "" {
			continue
		}
		if p.soup.left -= dt; p.soup.left <= 0 {
			p.soup = soup{last: p.last}
			continue
		}
		if p.taste != soupHic || !p.connected {
			continue
		}
		if p.hic -= dt; p.hic <= 0 {
			p.hic = hicMin + (hicMax-hicMin)*g.rng.Float64()
			g.all(Event{Kind: "hic", Who: p.id})
			g.noise(p)
		}
	}
}
