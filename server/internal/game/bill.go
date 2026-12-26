package game

import (
	"fmt"
	"strings"
)

// A conta do frigobar: cada quarto deixou um recibo do que consumiu, e a tabela de preços está em outro lugar.
// O grupo soma tudo e digita o total no caixa.

const puzzleBill = "conta"

var minibar = []struct{ one, many string }{
	{"amendoim", "amendoins"}, {"água sem água", "águas sem água"}, {"chocolate de 1998", "chocolates de 1998"},
	{"toalha", "toalhas"}, {"cotonete usado", "cotonetes usados"},
}

var billJokes = []string{
	"O resto já estava aberto quando eu cheguei.", "Nego tudo na presença do gerente.", "Não era eu. Era fome.",
	"Se tiver taxa, eu choro.", "Favor cobrar do assassino.", "O travesseiro já veio mordido.",
}

// bill sorteia preços e recibos, com o total sempre em três algarismos.
func (d *draw) bill(tables, rooms func() Object) {
	receipts := min(5, 2+d.people/2)
	prices := make([]int, len(minibar))
	for {
		total := 0
		var texts []string
		for i := range prices {
			prices[i] = 3 + d.r.IntN(27)
		}
		jokes := d.r.Perm(len(billJokes))
		for i := range receipts {
			kinds := d.r.Perm(len(minibar))[:2]
			var parts []string
			for _, k := range kinds {
				n := 1 + d.r.IntN(3)
				total += n * prices[k]
				parts = append(parts, count(n, minibar[k].one, minibar[k].many))
			}
			texts = append(texts, fmt.Sprintf("Consumi %s.\n\n%s", listed(parts), billJokes[jokes[i]]))
		}
		if total < 100 || total > 999 {
			continue
		}
		for i, text := range texts {
			d.letter(rooms(), clueFor(puzzleBill, "Recibo do frigobar "+fmt.Sprint(i+1), text))
		}
		d.m.code = fmt.Sprint(total)
		d.m.answers[puzzleBill] = "A conta dava R$ " + d.m.code + "."
		break
	}
	var lines []string
	for i, item := range minibar {
		lines = append(lines, fmt.Sprintf("%s: R$ %d", capital(item.one), prices[i]))
	}
	d.letter(tables(), clueFor(puzzleBill, "Tabela de preços", strings.Join(lines, "\n")+"\n\nRespirar no quarto é cortesia."))
}

func count(n int, one, many string) string {
	if n == 1 {
		return "1 " + one
	}
	return fmt.Sprintf("%d %s", n, many)
}

func (g *Game) useTill(p *player) {
	if !g.solvedNote(p, puzzleBill) {
		g.to(p.id, Open{Kind: kindTill, Size: len(g.mystery.code)})
	}
}

func (g *Game) tryBill(p *player, code string) {
	if g.done.done[puzzleBill] || !p.free() || !g.near(p, kindTill) || len(code) != len(g.mystery.code) {
		return
	}
	if code != g.mystery.code {
		p.mess++
		g.all(Event{Kind: "till", Who: p.id})
		return
	}
	g.solve(puzzleBill, p)
}
