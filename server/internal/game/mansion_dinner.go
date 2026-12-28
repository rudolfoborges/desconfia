package game

// The mansion's second plot, O jantar do general: the puzzles, where each one is, the options and the clues to the crime.
// What is drawn is in mansion_dinner_mystery.go.

var dinnerPlot = Plot{
	ID:   "dinner",
	Name: "O jantar do general",
	Puzzles: []Puzzle{
		{ID: puzzleSeats, Label: "Mesa", Clues: "fofocas",
			Goal: "Achem as fofocas dos convidados e arrumem os lugares da mesa no quarto do general."},
		{ID: puzzleBand, Label: "Orquestra",
			Goal: "Um gira o disco na biblioteca e imita o que ouvir. Outro repete no piano da sala de jantar."},
		{ID: puzzleToast, Label: "Brinde", Needs: []string{puzzleSeats},
			Goal: "Levem a bandeja da adega, no porão, até a mesa de jantar. Sem correr, e com alguém do lado."},
		{ID: puzzleStew, Label: "Sopa", Clues: "páginas", Needs: []string{puzzleBand, puzzleToast},
			Goal: "Achem as páginas da receita e joguem os ingredientes no caldeirão da cozinha, na ordem."},
	},
	doors: map[string][]string{
		"door-cellar": {puzzleSeats},
		"door-attic":  {puzzleBand},
	},
	Questions: dinnerQuestions,
	Clues:     dinnerClues,
	Letter:    "cauldron",
	slots:     dinnerSlots(),
	mystery:   dinnerMystery,
	Objects: []Object{
		place(1, kindSeats, kindSeats, "o plano da mesa", 17.25, 0.84, 8.7),
		place(0, kindDisc, kindDisc, "o gramofone", 21.1, 1, 6.65),
		place(0, kindPiano, kindPiano, "o piano", 9.6, 1, 18.55),
		place(-1, kindTray, kindTray, "a bandeja", 7.5, 0.5, 18.9),
		place(0, kindTable, kindTable, "a mesa de jantar", 4.6, 0.85, 17.1),

		// Clues to the crime: one on each side of the puzzle, so that each person who helped finds theirs
		place(1, "card", kindClue, "o cartão rasgado", 18.4, 0.86, 9.1),
		place(1, "serviette", kindClue, "o guardanapo rabiscado", 13.18, 1.5, 9.9),
		place(0, "record", kindClue, "a capa do disco", 23.82, 1.6, 6.7),
		place(0, "sheet-music", kindClue, "a partitura manchada", 10.82, 1.5, 18),
		place(-1, "tin-label", kindClue, "o rótulo do vinho", 6.18, 1.5, 17.6),
		place(0, "dinner-menu", kindClue, "o cardápio corrigido", 0.18, 1.5, 17.6),
	},
}

var dinnerQuestions = []Question{
	{ID: "who", Label: "Quem", Options: []string{"o general", "a soprano", "o dentista", "a sogra", "o bispo", "o mágico"}},
	{ID: "where", Label: "Onde", Options: []string{"na adega", "no sótão", "na despensa", "na galeria", "no quarto da condessa", "debaixo da mesa"}},
	{ID: "how", Label: "Como", Options: []string{"com um pudim envenenado", "com uma rolha de champanhe", "com um lustre solto", "com uma torta na cara", "com uma piada mortal", "com uma espinha de peixe"}},
}

var dinnerClues = []Clue{
	{ID: "card", Label: "Cartão rasgado", Puzzle: puzzleSeats, Question: "who", clears: true,
		text: "Um cartão de lugar, com a letra do assassino: \"Para a sobremesa, contar só com %s.\n\nOs outros três, só se sobrar pudim\"."},
	{ID: "serviette", Label: "Guardanapo rabiscado", Puzzle: puzzleSeats, Question: "where", clears: true,
		text: "\"Já experimentei cair morto %s. Ficou sem graça nos três.\n\nMelhor procurar um canto com mais drama.\""},
	{ID: "sheet-music", Label: "Partitura manchada", Puzzle: puzzleBand, Question: "how", clears: true,
		text: "Entre as notas, alguém escreveu: \"desisti de matar %s.\n\nNos ensaios, a vítima bateu palmas e pediu bis\"."},
	{ID: "record", Label: "Capa do disco", Puzzle: puzzleBand, Question: "who",
		text: "Grandes sucessos do velório, volume 2. Na dedicatória, três nomes: %s.\n\n\"Um de vocês vai inspirar o volume 3. Com carinho, o assassino.\""},
	{ID: "tin-label", Label: "Rótulo do vinho", Puzzle: puzzleToast, Question: "where",
		text: "\"Vinho tinto, encorpado, com notas de susto. Servir em um destes lugares: %s.\n\nAcompanha uma vítima, que já vai estar deitada.\""},
	{ID: "dinner-menu", Label: "Cardápio corrigido", Puzzle: puzzleToast, Question: "how",
		text: "O assassino riscou o cardápio inteiro e anotou no pé da página: \"hoje, um convidado sai de cena de um destes jeitos: %s.\n\nTaxa de serviço não inclusa\"."},
}
