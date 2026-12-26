package game

// O crime da mansão: as opções de cada pergunta e o texto das seis pistas.

var mansionQuestions = []Question{
	{ID: "quem", Label: "Quem", Options: []string{"a condessa", "o general", "o mordomo", "a cozinheira", "o encanador", "o papagaio"}},
	{ID: "onde", Label: "Onde", Options: []string{"no hall", "na biblioteca", "na cozinha", "na sala de jantar", "no banheiro", "no porão"}},
	{ID: "como", Label: "Como", Options: []string{"com um piano em queda", "com sopa envenenada", "com um candelabro", "com cócegas", "com um tapete traiçoeiro", "com um discurso de três horas"}},
}

var mansionClues = []Clue{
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
