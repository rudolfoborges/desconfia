package game

// The mansion's first plot, Crime à meia-noite: the puzzles, where each one is, the options and the clues to the crime.
// What is drawn is in mansion_crime_mystery.go.

var crimePlot = Plot{
	ID:   "crime",
	Name: "Crime à meia-noite",
	Puzzles: []Puzzle{
		{ID: puzzleClock, Label: "Relógio", Clues: "cartas",
			Goal: "Descubram nas cartas dos quartos a que horas o relógio do hall parou. Um segura a alavanca e outro acerta os ponteiros."},
		{ID: puzzleSafe, Label: "Cofre", Clues: "livros",
			Goal: "Achem os livros com número e abram o cofre da biblioteca. O quadro do poema dá a ordem."},
		{ID: puzzleWires, Label: "Luz", Needs: []string{puzzleClock},
			Goal: "Desçam ao porão pela cozinha e religuem a luz, com uma pessoa em cada quadro."},
		{ID: puzzleChest, Label: "Arca", Clues: "rabiscos", Needs: []string{puzzleSafe, puzzleWires},
			Goal: "Achem os rabiscos nas paredes e abram a arca do sótão, na ordem dos números."},
	},
	doors: map[string][]string{
		"door-cellar": {puzzleClock},
		"door-attic":  {puzzleSafe, puzzleWires},
	},
	Questions: crimeQuestions,
	Clues:     crimeClues,
	Light:     puzzleWires,
	Letter:    "chest",
	slots:     crimeSlots(),
	mystery:   crimeMystery,
	Objects: []Object{
		place(0, "clock", kindClock, "o relógio", 5.1, 1.7, 0.75),
		place(0, "lever", kindLever, "a alavanca", 0.45, 1.2, 8.5),
		place(0, "safe", kindSafe, "o cofre", 23.1, 0.7, 5.2),
		place(0, "picture", kindPoem, "o quadro", 14.6, 1.7, 9.8),
		place(-1, "panel-wine-cellar", kindPanel, "o quadro de luz da adega", 6.45, 1.4, 12.1),
		place(-1, "panel-boiler", kindPanel, "o quadro de luz da caldeira", 23.55, 1.4, 10.6),
		place(2, "chest", kindChest, "a arca", 15.5, 0.8, 5.45),

		// Clues to the crime: one on each side of the puzzle, so that each person who helped finds theirs
		place(0, "portrait", kindClue, "o retrato riscado", 6.4, 1.6, 0.18),
		place(0, "note", kindClue, "o bilhete do mordomo", 0.18, 1.5, 9.3),
		place(0, "diary", kindClue, "o diário do assassino", 21.2, 0.86, 6.5),
		place(0, "tree", kindClue, "a árvore genealógica", 23.82, 1.6, 6.7),
		place(-1, "plant", kindClue, "a planta rasgada", 23.82, 1.5, 12.3),
		place(-1, "till", kindClue, "a caixa de ferramentas", 6.6, 0.25, 13.7),
	},
}

var crimeQuestions = []Question{
	{ID: "who", Label: "Quem", Options: []string{"a condessa", "o general", "o mordomo", "a cozinheira", "o encanador", "o papagaio"}},
	{ID: "where", Label: "Onde", Options: []string{"no hall", "na biblioteca", "na cozinha", "na sala de jantar", "no banheiro", "no porão"}},
	{ID: "how", Label: "Como", Options: []string{"com um piano em queda", "com sopa envenenada", "com um candelabro", "com cócegas", "com um tapete traiçoeiro", "com um discurso de três horas"}},
}

var crimeClues = []Clue{
	{ID: "portrait", Label: "Retrato riscado", Puzzle: puzzleClock, Question: "who", clears: true,
		text: "Um retrato de família, todo mundo torto. Alguém riscou três deles: %s.\n\nEmbaixo, com a letra do assassino: \"estes eu deixo viver, porque ainda me devem dinheiro\"."},
	{ID: "note", Label: "Bilhete do mordomo", Puzzle: puzzleClock, Question: "where", clears: true,
		text: "\"Passei a noite de guarda %s. Ali não vai acontecer nada, eu garanto.\n\nDo resto da casa eu não garanto, porque peguei no sono.\""},
	{ID: "diary", Label: "Diário do assassino", Puzzle: puzzleSafe, Question: "how", clears: true,
		text: "\"Querido diário, hoje desisti de matar %s.\n\nNo primeiro ensaio eu tropecei, no segundo eu ri, e no terceiro quem quase morreu fui eu.\""},
	{ID: "tree", Label: "Árvore genealógica", Puzzle: puzzleSafe, Question: "who",
		text: "A árvore da família, com uma mancha de café bem no meio. O assassino circulou três nomes: %s.\n\nDo lado, ele anotou: \"é um destes três. Estou até nervoso\"."},
	{ID: "plant", Label: "Planta rasgada", Puzzle: puzzleWires, Question: "where",
		text: "Um pedaço da planta da casa, com um X em três lugares: %s.\n\nAtrás está escrito: \"vai ser em um destes, se eu não me perder de novo\"."},
	{ID: "till", Label: "Caixa de ferramentas", Puzzle: puzzleWires, Question: "how",
		text: "Falta muita coisa na caixa do assassino. O bilhete da tampa diz: \"Só levo o que vou usar hoje\".\n\nPelo que falta, ele ainda pode matar de três jeitos: %s."},
}
