package game

import (
	"fmt"
	"slices"
)

// A provisional plot to try the ship in blocks: four puzzles that already exist, in the places the final plots will use.
// It is out of the draw since Homem ao mar, and the file goes away once no saved room uses it.

var rehearsalPlot = Plot{
	ID:   "rehearsal",
	Name: "Ensaio geral",
	Puzzles: []Puzzle{
		{ID: puzzleCandles, Label: "Velas", Clues: "velas",
			Goal: "A luz do navio não é confiável. Deixem todas as velas acesas ao mesmo tempo: cada uma dura menos de um minuto."},
		{ID: puzzleWake, Label: "Tripulação", Clues: "marinheiros",
			Goal: "Só quem está no quadro da recepção vê qual marinheiro dormiu. Os outros correm para bater na cabine certa."},
		{ID: puzzleLoad, Label: "Carga", Needs: []string{puzzleCandles},
			Goal: "Dois levam a carga do porão até a cozinha, juntos e sem correr. Torçam para não vir onda."},
		{ID: puzzleWires, Label: "Farol", Needs: []string{puzzleWake, puzzleLoad},
			Goal: "Um quadro de luz na ponte e outro na casa de máquinas. Cada um vê a chave que o outro precisa puxar."},
	},
	doors: map[string][]string{
		"door-engine": {puzzleCandles},
		"door-bridge": {puzzleWake},
	},
	Questions: []Question{
		{ID: "quem", Label: "Quem", Options: []string{"o capitão", "a salva-vidas", "o náufrago", "a sereia do show", "o pescador", "o fiscal de boia"}},
		{ID: "onde", Label: "Onde", Options: []string{"na piscina", "no bote", "na casa de máquinas", "no buffet", "na cabine 7", "na ponte de comando"}},
		{ID: "como", Label: "Como", Options: []string{"com uma âncora no pé", "com uma boia furada", "com um peixe vencido", "com uma prancha ensaboada", "com um apito no ouvido", "com uma gaivota treinada"}},
	},
	Clues: []Clue{
		{ID: "whistle", Label: "Apito", Puzzle: puzzleCandles, Question: "quem", clears: true,
			text: "Riscado no apito: \"já risquei da lista %s.\n\nSobrou gente demais para um bote só\"."},
		{ID: "napkin", Label: "Guardanapo do buffet", Puzzle: puzzleCandles, Question: "onde",
			text: "Escrito com maionese: \"vai ser em um destes lugares: %s.\n\nLevar troca de roupa\"."},
		{ID: "ticket", Label: "Bilhete da cabine", Puzzle: puzzleWake, Question: "como", clears: true,
			text: "No verso da passagem: \"testei e não funciona %s.\n\nO manual do assassino mentiu\"."},
		{ID: "buoy", Label: "Boia com recado", Puzzle: puzzleWake, Question: "quem",
			text: "Na boia, com caneta: \"só um destes não sabe nadar: %s.\n\nQue coincidência boa\"."},
		{ID: "label", Label: "Etiqueta da carga", Puzzle: puzzleLoad, Question: "onde", clears: true,
			text: "Colada na carga: \"não entregar %s.\n\nLá tem testemunha\"."},
		{ID: "wrench", Label: "Chave inglesa", Puzzle: puzzleLoad, Question: "como",
			text: "Um papel enrolado na chave: \"o plano é um destes: %s.\n\nQuem achar isto, devolva a chave\"."},
	},
	Letter:  "caldeirao",
	slots:   shipCandles,
	mystery: rehearsalMystery,
	Objects: slices.Clone([]Object{
		place(0, kindKeys, kindKeys, "o quadro da tripulação", 20.68, 1.4, 6.3),
		place(0, kindStand, kindStand, "a bancada da cozinha", 6.6, 0.4, 10.7),
		place(2, "panel-bridge", kindPanel, "o quadro de luz da ponte", 5, 1.4, 3.35),
		place(-1, "panel-engine", kindPanel, "o quadro de luz das máquinas", 4.2, 1.4, 6.4),

		place(0, "whistle", kindClue, "o apito", 17.2, 0.86, 1.6),
		place(0, "napkin", kindClue, "o guardanapo", 15.3, 0.95, 10.42),
		place(1, "ticket", kindClue, "o bilhete", 29.6, 0.96, 6.4),
		place(2, "buoy", kindClue, "a boia", 16, 0.05, 3.2),
		place(-1, "label", kindClue, "a etiqueta", 21.2, 0.05, 4.4),
		place(-1, "wrench", kindClue, "a chave inglesa", 13.6, 0.05, 6.4),
	}),
}

var shipCandles = []Object{
	slot(0, 2.1, 0.86, 0.5), slot(0, 13.4, 0.86, 1.8), slot(0, 25.4, 1.16, 5.5), slot(0, 3.6, 0.96, 10.7), slot(0, 18.2, 0.86, 12.2),
	slot(1, 2.4, 0.86, 3), slot(1, 0.4, 0.66, 11.5), slot(1, 29.6, 0.96, 5.7), slot(1, 9.4, 0.86, 1.8), slot(1, 4.9, 0.86, 10.2), slot(1, 18.4, 0.86, 10.2),
	slot(2, 19.8, 1.2, 5),
}

func rehearsalMystery(d *draw) {
	c := &d.toys.Candles
	c.Want, c.Burn = min(6, d.people+1), 46
	spot := deal(d.r, shipCandles)
	for i := range c.Want {
		d.thing(spot(), fmt.Sprintf("vela-%d", i+1), kindCandle, "a vela")
	}
	d.wake()
	d.load(slot(-1, 21.4, 0, 8.4), "a carga misteriosa")
}
