package game

// O quarto enredo da mansão, A sessão espírita: um falecido sem assunto encerrado, e um assassino que quer a companhia dele.
// O que é sorteado fica em mansion_seance_mystery.go.

var seancePlot = Plot{
	ID:   "sessao",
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
		"porta-porao": {puzzleCandles},
		"porta-sotao": {puzzleGhost},
	},
	Questions: []Question{
		{ID: "quem", Label: "Quem", Options: []string{"a médium", "o cético", "a viúva", "o coveiro", "a cartomante", "o vendedor de velas"}},
		{ID: "onde", Label: "Onde", Options: []string{"no corredor", "na sala de jantar", "no banheiro", "na galeria", "no sótão", "na biblioteca"}},
		{ID: "como", Label: "Como", Options: []string{"com um susto", "com uma mesa voadora", "com uma bola de cristal", "com um chá de ectoplasma", "com uma vassoura desgovernada", "com uma maldição em latim"}},
	},
	Clues: []Clue{
		{ID: "castical", Label: "Castiçal riscado", Puzzle: puzzleCandles, Question: "quem", clears: true,
			text: "Riscado na base do castiçal: \"Os espíritos já têm planos para %s.\n\nDeixar esses três em paz, por enquanto\"."},
		{ID: "cera", Label: "Recado na cera", Puzzle: puzzleCandles, Question: "onde",
			text: "Alguém escreveu na cera ainda mole: \"o próximo fantasma vai assombrar um destes lugares: %s.\n\nJá encomendei a corrente\"."},
		{ID: "foto-borrada", Label: "Fotografia borrada", Puzzle: puzzleGhost, Question: "quem",
			text: "Na foto, um vulto acena atrás de três pessoas: %s.\n\nNo verso: \"uma delas vai aparecer bem melhor na próxima, já transparente\"."},
		{ID: "lencol", Label: "Lençol com furos", Puzzle: puzzleGhost, Question: "como", clears: true,
			text: "Bordado na barra do lençol: \"morri tentando, e não funciona, matar %s.\n\nFavor não insistir\"."},
		{ID: "sapatilha", Label: "Sapatilha perdida", Puzzle: puzzleDance, Question: "onde", clears: true,
			text: "Dentro da sapatilha, um papel dobrado: \"Ensaiei a cena do crime, e não cabe %s.\n\nPreciso de espaço para o giro final\"."},
		{ID: "pegadas", Label: "Pegadas de giz", Puzzle: puzzleDance, Question: "como",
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

		place(0, "castical", kindClue, "o castiçal riscado", 14.4, 0.95, 10.45),
		place(1, "cera", kindClue, "a cera derretida", 5.6, 0.86, 12.4),
		place(0, "foto-borrada", kindClue, "a fotografia borrada", 0.18, 1.5, 18.2),
		place(1, "lencol", kindClue, "o lençol com furos", 15.5, 1.4, 4.2),
		place(-1, "sapatilha", kindClue, "a sapatilha", 22.4, 0.1, 12.2),
		place(-1, "pegadas", kindClue, "as pegadas de giz", 9.8, 0.05, 17.4),
	},
}
