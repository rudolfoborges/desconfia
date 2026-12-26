package game

// A sopa do caldeirão: quem bebe ganha um efeito que todos veem e ouvem, por meio minuto.

const (
	soupLasts = 30.0
	hicMin    = 3.0 // segundos entre um soluço e outro
	hicMax    = 5.5
)

// Os efeitos. O navegador desenha cada um, e a fala do mordomo é "dica-sopa-<efeito>".
const (
	soupThin = "fina"   // corpo e voz fininhos
	soupHead = "cabeca" // cabeça gigante
	soupHic  = "soluco" // soluça e pula
)

var soups = []string{soupThin, soupHead, soupHic}

type soup struct {
	taste string // o efeito de agora, ou vazio
	last  string // o de antes, para não repetir
	left  float64
	hic   float64 // quanto falta para o próximo soluço
}

func (g *Game) drink(p *player) {
	if p.taste != "" {
		g.note(p, "sopa-calma", "")
		return
	}
	p.sips++
	g.pour(p)
}

// pour serve um gole, por vontade própria ou não.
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
	g.note(p, "sopa-"+taste, "")
}

// digest gasta o efeito. O soluço também é barulho, e no esconderijo o assassino ouve.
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
