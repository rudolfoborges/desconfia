package game

import "slices"

// O que muda a cada partida no Testamento da condessa: o rosto, o caminho do poodle, os carimbos e onde os avisos aparecem.

var petStops = spots(0, 9.4, 5.4, 1.6, 11.4, 9.4, 16.2, 18.4, 17.6, 19.4, 8.6, 22.6, 11.2, 2, 14.4, 13.6, 5)
var stampNoticeSlots = []Object{
	slot(0, 5.5, 0.86, 16.7), slot(0, 9.6, 0.95, 10.45), slot(0, 13.8, 1.35, 0.68), slot(0, 17.4, 1.35, 0.68), slot(0, 21, 1.35, 0.68),
	slot(0, 17.2, 1.35, 2.92), slot(1, 2, 0.76, 9.1), slot(1, 23.4, 0.66, 10.4), slot(1, 18.2, 1.35, 12.32), slot(1, 22.6, 0.76, 9.1),
}

func willSlots() []Object { return slices.Concat(petStops, stampNoticeSlots) }

var willStations = []station{
	{"carimbo-general", "o general", false}, {"carimbo-condessa", "a condessa", false}, {"carimbo-encanador", "o encanador", false},
	{"carimbo-cozinheira", "a cozinheira", false}, {"carimbo-morcego", "o morcego", true}, {"carimbo-rato", "o rato", true},
}

var stampTitles = []string{"Aviso do cartório", "Regra número sete", "Norma interna", "Ata da última briga", "Comunicado colado com chiclete", "Artigo 12, parágrafo torto"}

var willDecoys = []page{
	{Title: "Lista de presentes da condessa", Text: "Para o general: silêncio. Para o encanador: um curso. Para o poodle: tudo."},
	{Title: "Convite do velório", Text: "Haverá café. Não haverá herança para quem chegar atrasado. Nem para quem chegar cedo."},
	{Title: "Testamento, primeira versão", Text: "Deixo tudo para ninguém. Riscado: ninguém reclamou, então mudei de ideia."},
}

func willMystery(d *draw) {
	d.portrait()
	d.pet("o poodle", petStops, 5)
	d.load(slot(-1, 16, 0, 17), "o caixão da condessa")
	at := deal(d.r, stampNoticeSlots)
	d.stamps(willStations, at, stampTitles)
	joke := d.r.Perm(len(willDecoys))
	d.letter(at(), willDecoys[joke[0]])
	d.letter(at(), willDecoys[joke[1]])
	d.thing(slot(0, 21.5, 0.86, 6.7), paperID, kindItem, "o testamento")
}
