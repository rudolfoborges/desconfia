package game

// O primeiro enredo da mansão, Crime à meia-noite: os enigmas, onde cada um fica, as opções e as pistas do crime.
// O que é sorteado fica em mansion_crime_mystery.go.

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
		"porta-porao": {puzzleClock},
		"porta-sotao": {puzzleSafe, puzzleWires},
	},
	Questions: crimeQuestions,
	Clues:     crimeClues,
	Light:     puzzleWires,
	Letter:    "arca",
	slots:     crimeSlots(),
	mystery:   crimeMystery,
	Objects: []Object{
		place(0, "relogio", kindClock, "o relógio", 5.1, 1.7, 0.75),
		place(0, "alavanca", kindLever, "a alavanca", 0.45, 1.2, 8.5),
		place(0, "cofre", kindSafe, "o cofre", 23.1, 0.7, 5.2),
		place(0, "quadro", kindPoem, "o quadro", 14.6, 1.7, 9.8),
		place(-1, "quadro-adega", kindPanel, "o quadro de luz da adega", 6.45, 1.4, 12.1),
		place(-1, "quadro-caldeira", kindPanel, "o quadro de luz da caldeira", 23.55, 1.4, 10.6),
		place(2, "arca", kindChest, "a arca", 15.5, 0.8, 5.45),

		// Pistas do crime: uma de cada lado do enigma, para cada pessoa que ajudou achar a sua
		place(0, "retrato", kindClue, "o retrato riscado", 6.4, 1.6, 0.18),
		place(0, "bilhete", kindClue, "o bilhete do mordomo", 0.18, 1.5, 9.3),
		place(0, "diario", kindClue, "o diário do assassino", 21.2, 0.86, 6.5),
		place(0, "arvore", kindClue, "a árvore genealógica", 23.82, 1.6, 6.7),
		place(-1, "planta", kindClue, "a planta rasgada", 23.82, 1.5, 12.3),
		place(-1, "caixa", kindClue, "a caixa de ferramentas", 6.6, 0.25, 13.7),
	},
}

var crimeQuestions = []Question{
	{ID: "quem", Label: "Quem", Options: []string{"a condessa", "o general", "o mordomo", "a cozinheira", "o encanador", "o papagaio"}},
	{ID: "onde", Label: "Onde", Options: []string{"no hall", "na biblioteca", "na cozinha", "na sala de jantar", "no banheiro", "no porão"}},
	{ID: "como", Label: "Como", Options: []string{"com um piano em queda", "com sopa envenenada", "com um candelabro", "com cócegas", "com um tapete traiçoeiro", "com um discurso de três horas"}},
}

var crimeClues = []Clue{
	{ID: "retrato", Label: "Retrato riscado", Puzzle: puzzleClock, Question: "quem", clears: true,
		text: "Um retrato de família, todo mundo torto. Alguém riscou três deles: %s.\n\nEmbaixo, com a letra do assassino: \"estes eu deixo viver, porque ainda me devem dinheiro\"."},
	{ID: "bilhete", Label: "Bilhete do mordomo", Puzzle: puzzleClock, Question: "onde", clears: true,
		text: "\"Passei a noite de guarda %s. Ali não vai acontecer nada, eu garanto.\n\nDo resto da casa eu não garanto, porque peguei no sono.\""},
	{ID: "diario", Label: "Diário do assassino", Puzzle: puzzleSafe, Question: "como", clears: true,
		text: "\"Querido diário, hoje desisti de matar %s.\n\nNo primeiro ensaio eu tropecei, no segundo eu ri, e no terceiro quem quase morreu fui eu.\""},
	{ID: "arvore", Label: "Árvore genealógica", Puzzle: puzzleSafe, Question: "quem",
		text: "A árvore da família, com uma mancha de café bem no meio. O assassino circulou três nomes: %s.\n\nDo lado, ele anotou: \"é um destes três. Estou até nervoso\"."},
	{ID: "planta", Label: "Planta rasgada", Puzzle: puzzleWires, Question: "onde",
		text: "Um pedaço da planta da casa, com um X em três lugares: %s.\n\nAtrás está escrito: \"vai ser em um destes, se eu não me perder de novo\"."},
	{ID: "caixa", Label: "Caixa de ferramentas", Puzzle: puzzleWires, Question: "como",
		text: "Falta muita coisa na caixa do assassino. O bilhete da tampa diz: \"Só levo o que vou usar hoje\".\n\nPelo que falta, ele ainda pode matar de três jeitos: %s."},
}
