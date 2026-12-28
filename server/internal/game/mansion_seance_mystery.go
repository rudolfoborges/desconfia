package game

import (
	"fmt"
	"slices"
)

// What changes in each match of A sessão espírita: the candles, the deceased, the steps and the word.

var candleSlots = []Object{
	slot(0, 9.6, 0.95, 10.45), slot(0, 21.5, 0.86, 6.7), slot(0, 16, 0.96, 16.1), slot(0, 7.1, 0.86, 16.7), slot(0, 4.5, 0.86, 4.8), slot(0, 21.4, 0.75, 12.4),
	slot(1, 2, 0.76, 9.1), slot(1, 18.2, 0.86, 9.1), slot(1, 8.45, 0.96, 8.1), slot(1, 0.6, 0.66, 10.4), slot(1, 22.6, 0.76, 9.1), slot(1, 6.6, 0.86, 12.4),
}
var wordSlots = []Object{
	slot(0, 13.8, 1.35, 0.68), slot(0, 17.4, 1.35, 0.68), slot(0, 21, 1.35, 0.68), slot(0, 17.2, 1.35, 2.92), slot(0, 15.8, 1.35, 6.78),
	slot(1, 23.4, 0.66, 10.4), slot(1, 18.2, 1.35, 12.32), slot(1, 0.18, 1.5, 5.4), slot(1, 23.82, 1.5, 3), slot(0, 23.82, 1.5, 14.4), slot(0, 2, 1.5, 12.82),
}
var cellarWordSlots = []Object{slot(-1, 12.3, 1.5, 8.18), slot(-1, 6.18, 1.5, 14.6), slot(-1, 23.82, 1.5, 16.5)}
var atticWordSlots = []Object{slot(2, 8.18, 1.5, 4.4), slot(2, 23.82, 1.5, 5), slot(2, 16, 1.5, 9.82)}

func seanceSlots() []Object {
	return slices.Concat(candleSlots, wordSlots, cellarWordSlots, atticWordSlots)
}

var ghostNames = []string{
	"Tio Osvaldo", "Dona Cremilda", "Sargento Pança", "Madame Gigi", "Doutor Nogueira", "Vó Zulmira", "Barão Tibúrcio", "Irmã Celeste",
	"Primo Anacleto", "Tia Perpétua", "Coronel Bastos", "Dona Filó", "Mestre Juvenal", "Seu Abelardo",
}

var ghostWords = []string{"SOPA", "PATO", "MEIA", "BODE", "TATU", "BIFE", "SUSTO", "CUECA", "GAMBA", "TORTA", "PINGO", "PERUCA", "PIJAMA", "BIGODE", "PEPINO", "PANELA", "CHULE", "BAFO"}
var ghostWordTitles = []string{"Folha rasgada", "Sussurro anotado", "Letra na poeira", "Guardanapo do além", "Recado gelado", "Arranhão na página"}

var seanceDecoys = []page{
	{Title: "Tabela de preços da médium", Text: "Contato simples: 20. Contato com choro: 35. Pedir desculpa a parente: sob consulta."},
	{Title: "Regras da casa para fantasmas", Text: "Arrastar corrente só até as dez. Atravessar parede, sempre pela direita."},
}

func seanceMystery(d *draw) {
	c := &d.toys.Candles
	c.Want, c.Burn = min(7, d.people+2), 42
	spot := deal(d.r, candleSlots)
	for i := range c.Want {
		d.thing(spot(), fmt.Sprintf("candle-%d", i+1), kindCandle, "a vela")
	}
	d.ghosts(ghostNames)
	d.dance(slot(-1, 19.4, 0, 12))
	house, below, above := deal(d.r, wordSlots), deal(d.r, cellarWordSlots), deal(d.r, atticWordSlots)
	d.word(ghostWords, func(i int) Object {
		return []func() Object{below, above, house, house, house, house}[i]()
	}, ghostWordTitles, "O assunto que o falecido deixou em aberto tem nome.\n\nA %s letra é %s.")
	joke := d.r.Perm(len(seanceDecoys))
	d.letter(house(), seanceDecoys[joke[0]])
}
