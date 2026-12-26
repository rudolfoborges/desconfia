package game

import (
	"math/rand/v2"
	"slices"
	"strings"
	"unicode/utf8"
)

// O plano da mesa: sentar os convidados todos do mesmo lado, seguindo as fofocas espalhadas pela casa.
// As fofocas deixam uma ordem só, e nenhuma sobra.

const puzzleSeats = "mesa"

// Os tipos de fofoca. O texto de cada uma fica no enredo.
const (
	gossipNext  = "colado" // a logo ao lado de b, com a mais perto da porta
	gossipApart = "longe"  // a e b nunca lado a lado
	gossipGap   = "entre"  // exatamente uma pessoa entre a e b
	gossipFirst = "porta"  // a na ponta da porta
	gossipLast  = "piano"  // a na ponta do piano
	gossipInner = "meio"   // a longe das pontas
	gossipSide  = "lado"   // a mais perto da porta que b
	perGossip   = 2        // quantas fofocas do mesmo tipo podem sair, para não repetir a piada
)

type gossip struct {
	kind string
	a, b int
}

// holds diz se a fofoca vale com cada convidado na cadeira at[convidado]. A cadeira 0 é a da porta.
func (f gossip) holds(at []int) bool {
	a, b, last := at[f.a], at[f.b], len(at)-1
	switch f.kind {
	case gossipNext:
		return b == a+1
	case gossipApart:
		return a-b != 1 && b-a != 1
	case gossipGap:
		return a-b == 2 || b-a == 2
	case gossipFirst:
		return a == 0
	case gossipLast:
		return a == last
	case gossipInner:
		return a != 0 && a != last
	case gossipSide:
		return a < b
	}
	return false
}

// orders são todas as formas de sentar n convidados.
func orders(n int) [][]int {
	if n == 0 {
		return [][]int{{}}
	}
	var out [][]int
	for _, o := range orders(n - 1) {
		for i := range n {
			out = append(out, slices.Insert(slices.Clone(o), i, n-1))
		}
	}
	return out
}

func agree(all [][]int, list []gossip) [][]int {
	return slices.DeleteFunc(slices.Clone(all), func(at []int) bool {
		return slices.ContainsFunc(list, func(f gossip) bool { return !f.holds(at) })
	})
}

// drawSeats sorteia quem senta em cada cadeira e as fofocas que levam a essa ordem, e só a ela.
func drawSeats(r *rand.Rand, n int) (seats []int, list []gossip) {
	all := orders(n)
	for {
		at := all[r.IntN(len(all))]
		var truths []gossip
		for a := range n {
			for _, kind := range []string{gossipFirst, gossipLast, gossipInner} {
				truths = append(truths, gossip{kind, a, a})
			}
			for b := range n {
				if a == b {
					continue
				}
				truths = append(truths, gossip{gossipNext, a, b}, gossip{gossipSide, a, b})
				if a < b {
					truths = append(truths, gossip{gossipApart, a, b}, gossip{gossipGap, a, b})
				}
			}
		}
		truths = slices.DeleteFunc(truths, func(f gossip) bool { return !f.holds(at) })
		r.Shuffle(len(truths), func(i, j int) { truths[i], truths[j] = truths[j], truths[i] })

		list = nil
		left, used, ends := all, map[string]int{}, 0
		for _, f := range truths {
			end := f.kind == gossipFirst || f.kind == gossipLast
			if used[f.kind] == perGossip || end && ends > 0 { // com as duas pontas de graça, sobra pouco para pensar
				continue
			}
			rest := agree(left, []gossip{f})
			if len(rest) == len(left) {
				continue
			}
			list, left = append(list, f), rest
			if used[f.kind]++; end {
				ends++
			}
			if len(left) == 1 {
				break
			}
		}
		for i := len(list) - 1; i >= 0; i-- { // uma fofoca que já não faz falta só daria mais uma volta pela casa
			if without := slices.Delete(slices.Clone(list), i, i+1); len(agree(all, without)) == 1 {
				list = without
			}
		}
		if len(left) != 1 || len(list) < 3 || len(list) > n {
			continue
		}
		seats = make([]int, n)
		for guest, chair := range at {
			seats[chair] = guest
		}
		return seats, list
	}
}

func (g *Game) useSeats(p *player) {
	if g.done.done[puzzleSeats] {
		g.note(p, "mesa-pronta", "")
		return
	}
	g.to(p.id, Open{Kind: kindSeats, Size: len(g.mystery.seats), Names: g.mystery.guests})
}

// trySeats recebe um algarismo por cadeira, da porta para o piano: o número do convidado em guests.
func (g *Game) trySeats(p *player, code string) {
	seats := g.mystery.seats
	if len(seats) == 0 || g.done.done[puzzleSeats] || !p.free() || !g.near(p, kindSeats) || len(code) != len(seats) {
		return
	}
	for i, guest := range seats {
		if int(code[i])-'0' != guest {
			g.all(Event{Kind: "riot", Who: p.id})
			return
		}
	}
	g.solve(puzzleSeats, p)
}

// seating é a ordem certa por extenso, para o fim da partida.
func (m Mystery) seating() string {
	names := make([]string, len(m.seats))
	for i, guest := range m.seats {
		names[i] = m.guests[guest]
	}
	return listed(names)
}

// capital põe a primeira letra em maiúscula: "o bispo" no começo da frase.
func capital(s string) string {
	_, n := utf8.DecodeRuneInString(s)
	return strings.ToUpper(s[:n]) + s[n:]
}

// of junta a preposição ao artigo: "do bispo", "da soprano".
func of(name string) string { return "d" + name }
