package game

import "slices"

// The second plot of the hospital: the new disease started with somebody, and the group has to find out with whom.

var zeroPlot = Plot{
	ID:   "patient-zero",
	Name: "O paciente zero",
	Puzzles: []Puzzle{
		{ID: puzzleGuinea, Label: "Cobaia", Clues: "rótulos",
			Goal: "Os frascos da farmácia perderam o rótulo. Um prova, os outros dizem o que mudou nele, e alguém normal escreve na ficha."},
		{ID: puzzleHiccups, Label: "Soluço", Clues: "sustos",
			Goal: "O raio X não aceita ninguém pulando. Sumam da vista de quem está com soluço e apareçam de repente, bem na frente."},
		{ID: puzzleBlend, Label: "Mistura", Clues: "exames", Needs: []string{puzzleGuinea},
			Goal: "O microscópio do subsolo pede um germe de cada cor. Cada um pega uma doença, e vocês se esbarram para misturar."},
		{ID: puzzleAirlock, Label: "Quarentena", Needs: []string{puzzleHiccups, puzzleBlend},
			Goal: "Atravessem a câmara da ala fechada. Cabem poucos, alguém volta para abrir, e pulseiras da mesma cor não ficam a sós."},
	},
	doors: map[string][]string{
		"door-basement": {puzzleGuinea},
		"door-upper":    {puzzleHiccups},
	},
	cleared: slices.Concat(shelvesAway(aisleFirst), airlockDoors, nightDoorsAway(), pillarsAway()),
	Questions: []Question{
		{ID: "quem", Label: "Quem", Options: []string{"o virologista", "a farmacêutica", "o primo que espirrou", "a vendedora de máscara", "o cientista", "o hamster do laboratório"}},
		{ID: "onde", Label: "Onde", Options: []string{"na triagem", "na farmácia", "no raio X", "no quarto 2", "no refeitório", "no gerador"}},
		{ID: "como", Label: "Como", Options: []string{"com xarope amargo", "com um espirro à queima-roupa", "com vitamina demais", "com um abraço contagioso", "com o chá da vovó", "com a bula inteira em voz alta"}},
	},
	Clues: []Clue{
		{ID: "mask", Label: "Máscara", Puzzle: puzzleGuinea, Question: "quem", clears: true,
			text: "Bordado por dentro da máscara: \"testaram e deu negativo: %s.\n\nO resto não quis soprar\"."},
		{ID: "thermometer", Label: "Termômetro", Puzzle: puzzleGuinea, Question: "onde",
			text: "Gravado no vidro: \"a febre começou em um destes lugares: %s.\n\nPassou de quarenta, e o termômetro pediu demissão\"."},
		{ID: "leaflet", Label: "Bula", Puzzle: puzzleHiccups, Question: "como", clears: true,
			text: "Na bula, em letra minúscula: \"não foi %s.\n\nIsso só dá sono\"."},
		{ID: "contact-list", Label: "Lista de contatos", Puzzle: puzzleHiccups, Question: "quem",
			text: "No alto da lista: \"o paciente zero apertou a mão de um destes: %s.\n\nLavar bem\"."},
		{ID: "petri", Label: "Placa", Puzzle: puzzleBlend, Question: "onde", clears: true,
			text: "Riscado na tampa: \"não cresceu nada %s.\n\nNem mofo quis\"."},
		{ID: "cage-tag", Label: "Plaqueta da gaiola", Puzzle: puzzleBlend, Question: "como",
			text: "Atrás da plaqueta: \"o hamster viu tudo e apontou para um destes: %s.\n\nDepois voltou para a rodinha\"."},
	},
	Letter:  "caldeirao",
	mystery: zeroMystery,
	Objects: []Object{
		place(0, kindVials, kindVials, "os frascos sem rótulo", 19.4, 1.15, 4),
		place(0, kindVialChart, kindVialChart, "a ficha dos frascos", 18.2, 1.4, 2.25),
		place(0, kindScanDesk, kindScanDesk, "o painel do raio X", 31.05, 1.15, 1.3),
		place(-1, "dish-0", kindDish, "o pratinho vermelho", 20.2, 0.95, 10.6),
		place(-1, "dish-1", kindDish, "o pratinho amarelo", 21, 1.2, 0.8),
		place(-1, "dish-2", kindDish, "o pratinho azul", 16.1, 1.3, 4.6),
		place(-1, kindMicro, kindMicro, "o microscópio", 28, 0.95, 10.55),
		place(2, kindAirlock, kindAirlock, "o botão da quarentena", 24.4, 1.2, 4.72),
		place(2, kindAirlockLever, kindAirlockLever, "a alavanca da câmara", 24.8, 1.2, 3),

		place(0, "mask", kindClue, "a máscara", 13.3, 0.86, 2.3),
		place(0, "thermometer", kindClue, "o termômetro", 7.6, 0.05, 12.6),
		place(1, "leaflet", kindClue, "a bula", 4.4, 0.86, 6.7),
		place(1, "contact-list", kindClue, "a lista de contatos", 7, 1.01, 13.2),
		place(-1, "petri", kindClue, "a placa", 27.4, 0.05, 9.2),
		place(-1, "cage-tag", kindClue, "a plaqueta da gaiola", 17.4, 0.05, 12.6),
	},
}

func zeroMystery(d *draw) {
	d.guinea()
	d.hiccups()
	d.blend()
	d.airlock()
}
