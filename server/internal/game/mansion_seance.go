package game

// The mansion's fourth plot, A sessão espírita: a dead man with no unfinished business, and a killer who wants his company.
// What is drawn is in mansion_seance_mystery.go.

var seancePlot = Plot{
	ID:   "seance",
	Name: "A sessão espírita",
	Puzzles: []Puzzle{
		{ID: puzzleCandles, Label: "Velas", Clues: "acesas",
			Goal: "Acendam todas as velas do térreo e do andar de cima ao mesmo tempo. Cada uma dura pouco: dividam a casa."},
		{ID: puzzleGhost, Label: "Fantasma",
			Goal: "Um pergunta à bola de cristal, na sala de jantar. Outro abre o álbum no quarto do general e avisa quando o fantasma mentiu."},
		{ID: puzzleDance, Label: "Dança", Needs: []string{puzzleCandles},
			Goal: "No porão, um lê os passos no grimório. Outro para em cima de cada desenho do tapete, na ordem."},
		{ID: puzzleBoard, Label: "Tabuleiro", Clues: "letras", Needs: []string{puzzleGhost, puzzleDance},
			Goal: "Achem as letras da palavra e subam ao sótão. No tabuleiro, todos empurram o mesmo ponteiro."},
	},
	doors: map[string][]string{
		"door-cellar": {puzzleCandles},
		"door-attic":  {puzzleGhost},
	},
	Questions: []Question{
		{ID: "who", Label: "Quem", Options: []string{"a médium", "o cético", "a viúva", "o coveiro", "a cartomante", "o vendedor de velas"}},
		{ID: "where", Label: "Onde", Options: []string{"no corredor", "na sala de jantar", "no banheiro", "na galeria", "no sótão", "na biblioteca"}},
		{ID: "how", Label: "Como", Options: []string{"com um susto", "com uma mesa voadora", "com uma bola de cristal", "com um chá de ectoplasma", "com uma vassoura desgovernada", "com uma maldição em latim"}},
	},
	Clues: []Clue{
		{ID: "candlestick", Label: "Castiçal riscado", Puzzle: puzzleCandles, Question: "who", clears: true,
			text: "Riscado na base do castiçal: \"Os espíritos já têm planos para %s.\n\nDeixar esses três em paz, por enquanto\"."},
		{ID: "wax", Label: "Recado na cera", Puzzle: puzzleCandles, Question: "where",
			text: "Alguém escreveu na cera ainda mole: \"o próximo fantasma vai assombrar um destes lugares: %s.\n\nJá encomendei a corrente\"."},
		{ID: "blurry-photo", Label: "Fotografia borrada", Puzzle: puzzleGhost, Question: "who",
			text: "Na foto, um vulto acena atrás de três pessoas: %s.\n\nNo verso: \"uma delas vai aparecer bem melhor na próxima, já transparente\"."},
		{ID: "sheet", Label: "Lençol com furos", Puzzle: puzzleGhost, Question: "how", clears: true,
			text: "Bordado na barra do lençol: \"morri tentando, e não funciona, matar %s.\n\nFavor não insistir\"."},
		{ID: "ballet-shoe", Label: "Sapatilha perdida", Puzzle: puzzleDance, Question: "where", clears: true,
			text: "Dentro da sapatilha, um papel dobrado: \"Ensaiei a cena do crime, e não cabe %s.\n\nPreciso de espaço para o giro final\"."},
		{ID: "tracks", Label: "Pegadas de giz", Puzzle: puzzleDance, Question: "how",
			text: "As pegadas formam uma frase: \"passo um, passo dois, e a vítima cai de um destes jeitos: %s.\n\nPasso três: fugir com elegância\"."},
	},
	Letter:  kindBoard,
	slots:   seanceSlots(),
	mystery: seanceMystery,
	Objects: []Object{
		place(0, kindBall, kindBall, "a bola de cristal", 4.6, 1, 16.2),
		place(1, kindAlbum, kindAlbum, "o álbum dos falecidos", 17.25, 0.9, 8.7),
		place(-1, kindSteps, kindSteps, "o grimório", 7.5, 1, 18.8),
		place(2, kindBoard, kindBoard, "o tabuleiro", 15.5, 0.9, 4.9),

		place(0, "candlestick", kindClue, "o castiçal riscado", 14.4, 0.95, 10.45),
		place(1, "wax", kindClue, "a cera derretida", 5.6, 0.86, 12.4),
		place(0, "blurry-photo", kindClue, "a fotografia borrada", 0.18, 1.5, 18.2),
		place(1, "sheet", kindClue, "o lençol com furos", 15.5, 1.4, 4.2),
		place(-1, "ballet-shoe", kindClue, "a sapatilha", 22.4, 0.1, 12.2),
		place(-1, "tracks", kindClue, "as pegadas de giz", 9.8, 0.05, 17.4),
	},
}
