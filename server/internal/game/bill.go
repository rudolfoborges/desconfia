package game

import (
	"fmt"
	"strings"
)

// The minibar bill: each bedroom left a receipt of what it had, and the price list is somewhere else.
// The group adds everything up and types the total into the till.

const puzzleBill = "bill"

var minibar = []struct{ one, many string }{
	{"amendoim", "amendoins"}, {"água sem água", "águas sem água"}, {"chocolate de 1998", "chocolates de 1998"},
	{"toalha", "toalhas"}, {"cotonete usado", "cotonetes usados"},
}

var billJokes = []string{
	"O resto já estava aberto quando eu cheguei.", "Nego tudo na presença do gerente.", "Não era eu. Era fome.",
	"Se tiver taxa, eu choro.", "Favor cobrar do assassino.", "O travesseiro já veio mordido.",
}

// bill draws prices and receipts whose total always has three digits.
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
		g.open(p, kindTill, Open{Size: len(g.mystery.code)})
	}
}

func (g *Game) tryBill(p *player, code string) {
	if g.done.done[puzzleBill] || !g.handling(p, kindTill) || len(code) != len(g.mystery.code) {
		return
	}
	if code != g.mystery.code {
		p.mess++
		g.all(Event{Kind: "till", Who: p.id})
		return
	}
	g.solve(puzzleBill, p)
}
