package game

import "slices"

// Queijo clandestino: there is contraband aboard, and it can be smelled from afar.

var cheesePlot = Plot{
	ID:   "cheese",
	Name: "Queijo clandestino",
	Puzzles: []Puzzle{
		{ID: puzzleScent, Label: "Faro", Clues: "queijos",
			Goal: "Há queijo escondido em uma das caixas iguais. Quem sente o cheiro não aguenta chegar perto. Quem está com o prendedor no nariz abre a caixa, mas não sente nada."},
		{ID: puzzleXRay, Label: "Raio X", Clues: "malas proibidas",
			Goal: "Na recepção, as malas passam na esteira. Na enfermaria, a tela mostra o que há dentro, sem a cor. Tirem só as proibidas. A placa diz quais são."},
		{ID: puzzleCrane, Label: "Guindaste", Clues: "queijos gigantes", Needs: []string{puzzleScent},
			Goal: "Cada alavanca do porão leva o gancho para um lado só. Peguem o queijo gigante e soltem na escotilha. Se o gancho balançar demais, ele escapa."},
		{ID: puzzleCustoms, Label: "Alfândega", Needs: []string{puzzleXRay, puzzleCrane},
			Goal: "Peçam liberação no rádio da ponte. O fiscal liga para uma pessoa de cada vez e depois confere com outra. Inventem à vontade, mas digam todos a mesma coisa."},
	},
	doors: map[string][]string{
		"door-engine": {puzzleScent},
		"door-bridge": {puzzleXRay},
	},
	Questions: []Question{
		{ID: "quem", Label: "Quem", Options: []string{"a queijeira", "o cozinheiro", "a fiscal", "o garçom", "o clandestino", "o rato de estimação"}},
		{ID: "onde", Label: "Onde", Options: []string{"na cozinha", "no buffet", "no porão de carga", "no frigorífico", "na cabine 5", "no bar"}},
		{ID: "como", Label: "Como", Options: []string{"com um queijo rolante", "com maionese ao sol", "com uma panela de pressão", "com um camarão suspeito", "com um palito de dente", "com um buffet livre"}},
	},
	Clues: []Clue{
		{ID: "cheese-label", Label: "Rótulo do queijo", Puzzle: puzzleScent, Question: "quem", clears: true,
			text: "No verso do rótulo: \"jantaram comigo a noite toda e ninguém levantou: %s.\n\nNem para lavar a louça\"."},
		{ID: "menu", Label: "Cardápio rabiscado", Puzzle: puzzleScent, Question: "como",
			text: "Rabiscado no cardápio: \"a sobremesa da vítima vai ser uma destas: %s.\n\nServir com um sorriso\"."},
		{ID: "luggage-tag", Label: "Etiqueta de bagagem", Puzzle: puzzleXRay, Question: "onde",
			text: "Escrito na etiqueta: \"entregar o pacote em um destes lugares: %s.\n\nSe perguntarem, é queijo\"."},
		{ID: "napkin", Label: "Guardanapo", Puzzle: puzzleXRay, Question: "quem",
			text: "Anotado no guardanapo: \"um destes me pagou com moedas e pressa: %s.\n\nFicou devendo 30 centavos\"."},
		{ID: "cargo-list", Label: "Lista de carga", Puzzle: puzzleCrane, Question: "como", clears: true,
			text: "Riscado na lista de carga: \"não embarcou, porque vazou: %s.\n\nO rato chorou\"."},
		{ID: "rat-map", Label: "Mapa do rato", Puzzle: puzzleCrane, Question: "onde", clears: true,
			text: "Um mapa minúsculo, com letra de rato: \"aqui não acontece nada de noite: %s.\n\nNem migalha\"."},
	},
	Letter:  "caldeirao",
	slots:   pegSlots,
	mystery: cheeseMystery,
	Objects: append(slices.Clone(cheeseBoxes),
		place(0, kindBelt, kindBelt, "a esteira", 24.3, 1.2, 5.55),
		place(0, kindScanner, kindScanner, "a tela do raio X", 22.2, 1.3, 7.6),

		place(-1, "crane-w", kindCrane, "a alavanca", 17.3, 1.1, 0.9),
		place(-1, "crane-e", kindCrane, "a alavanca", 17.3, 1.1, 2.1),
		place(-1, "crane-s", kindCrane, "a alavanca", 22.7, 1.1, 3.8),
		place(-1, "crane-n", kindCrane, "a alavanca", 22.7, 1.1, 4.95),
		place(-1, craneGrab, kindCrane, "o botão da garra", 19.4, 1.2, 6.1),
		place(-1, kindChute, kindChute, "a escotilha", 19.3, 0, 9.8),

		place(2, kindRadio, kindRadio, "o rádio", 3.3, 1.1, 6),
		place(0, "hotline-1", kindHotline, "o telefone da cozinha", 8, 1.4, 7.55),
		place(0, "hotline-2", kindHotline, "o telefone do camarim", 5.75, 1.4, 3.4),
		place(0, "hotline-3", kindHotline, "o telefone do salão", 20.25, 1.4, 6.3),
		place(1, "hotline-4", kindHotline, "o telefone do corredor", 22.75, 1.4, 3.6),
		place(1, "hotline-5", kindHotline, "o telefone da cabine do capitão", 4.25, 1.4, 8),
		place(-1, "hotline-6", kindHotline, "o telefone da casa de máquinas", 16.75, 1.4, 7),
		place(2, "hotline-7", kindHotline, "o telefone do convés", 23.9, 1.4, 6),

		place(0, "cheese-label", kindClue, "o rótulo do queijo", 14.6, 0.05, 4.4),
		place(1, "menu", kindClue, "o cardápio rabiscado", 26.2, 0.05, 6.2),
		place(0, "luggage-tag", kindClue, "a etiqueta de bagagem", 27.4, 0.05, 6.4),
		place(0, "napkin", kindClue, "o guardanapo", 25, 0.8, 7.9),
		place(-1, "cargo-list", kindClue, "a lista de carga", 21.2, 1.25, 10.2),
		place(-1, "rat-map", kindClue, "o mapa do rato", 18.2, 0.05, 5.2),
	),
}

// cheeseBoxes are all the same. The cheese moves from one to another.
var cheeseBoxes = []Object{
	place(0, "stash-1", kindStash, "a caixa", 11.2, 0, 0.6),
	place(0, "stash-2", kindStash, "a caixa", 15.3, 0, 0.6),
	place(0, "stash-3", kindStash, "a caixa", 19.7, 0, 0.6),
	place(0, "stash-4", kindStash, "a caixa", 6.3, 0, 12.4),
	place(0, "stash-5", kindStash, "a caixa", 2.3, 0, 12.3),
	place(0, "stash-6", kindStash, "a caixa", 21.4, 0, 12.3),
	place(0, "stash-7", kindStash, "a caixa", 27, 0, 10.6),
	place(0, "stash-8", kindStash, "a caixa", 29.3, 0, 6.6),
	place(1, "stash-9", kindStash, "a caixa", 12.8, 0, 4.4),
	place(1, "stash-10", kindStash, "a caixa", 17.3, 0, 4.4),
	place(1, "stash-11", kindStash, "a caixa", 12.8, 0, 7.6),
	place(1, "stash-12", kindStash, "a caixa", 29.3, 0, 8.4),
}
