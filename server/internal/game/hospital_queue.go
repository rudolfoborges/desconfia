package game

import "slices"

// The fourth plot of the hospital: after thirty-two years, somebody is about to be called, and it is not for an appointment.

var queuePlot = Plot{
	ID:   "queue",
	Name: "A fila que não anda",
	Puzzles: []Puzzle{
		{ID: puzzleTicket, Label: "Senha", Clues: "filas",
			Goal: "Cada um pega uma senha e guarda segredo. Vão ao guichê da menor para a maior, sem combinar. Os esqueletos da fila dão o ritmo."},
		{ID: puzzleJelly, Label: "Gelatina", Clues: "chaves",
			Goal: "As chaves da ala fechada grudaram no teto do refeitório. Quem cai na gelatina joga o outro para cima. Deem o impulso na hora certa."},
		{ID: puzzleHeart, Label: "Coração de borracha", Needs: []string{puzzleTicket},
			Goal: "Levem o coração da câmara fria até o boneco do arquivo. Ele dispara na mão, então passem de um para o outro, e olhem para quem joga."},
		{ID: puzzleLaughter, Label: "Gás do riso", Clues: "marcas", Needs: []string{puzzleJelly, puzzleHeart},
			Goal: "O gerador do subsolo funciona a riso. Fiquem em volta dele, olhem um para a cara do outro e riam, todos juntos."},
	},
	doors: map[string][]string{
		"door-basement": {puzzleTicket},
		"door-upper":    {puzzleJelly},
	},
	cleared: slices.Concat(shelvesAway(aisleFirst), airlockAway(), nightDoorsAway(), pillarsAway()),
	Questions: []Question{
		{ID: "quem", Label: "Quem", Options: []string{"o primeiro da fila", "a moça do guichê", "o segurança", "a acompanhante", "o tio que fura fila", "a moça do café"}},
		{ID: "onde", Label: "Onde", Options: []string{"na recepção", "na triagem", "no refeitório", "no gerador", "no quarto 1", "no centro cirúrgico"}},
		{ID: "como", Label: "Como", Options: []string{"com uma senha perdida", "com uma cadeira de plástico", "com o café da máquina", "com um ventilador solto", "com a música de espera", "com um formulário em três vias"}},
	},
	Clues: []Clue{
		{ID: "roll-call", Label: "Lista de chamada", Puzzle: puzzleTicket, Question: "quem", clears: true,
			text: "Na lista de 1994, com um risco em cima: \"estavam no banheiro quando aconteceu: %s.\n\nPerderam a vez, mas têm álibi\"."},
		{ID: "crossword", Label: "Palavras cruzadas", Puzzle: puzzleTicket, Question: "onde",
			text: "Escrito nos quadradinhos: \"foi em um destes lugares: %s.\n\nSobrou o 7 vertical\"."},
		{ID: "dessert-spoon", Label: "Colher de sobremesa", Puzzle: puzzleJelly, Question: "como", clears: true,
			text: "Gravado no cabo da colher: \"não foi %s.\n\nTambém não fui eu, que estou presa aqui desde 1994\"."},
		{ID: "menu", Label: "Cardápio", Puzzle: puzzleJelly, Question: "quem",
			text: "No verso do cardápio: \"quem fez aquilo pediu gelatina antes. É um destes: %s.\n\nNinguém repetiu\"."},
		{ID: "heart-strip", Label: "Eletrocardiograma", Puzzle: puzzleHeart, Question: "onde", clears: true,
			text: "Entre um pico e outro, a máquina escreveu: \"o coração não disparou %s.\n\nAli ele até cochilou\"."},
		{ID: "visitor-badge", Label: "Crachá de visita", Puzzle: puzzleHeart, Question: "como",
			text: "Atrás do crachá: \"entrei para visitar e vi tudo. Foi de um destes jeitos: %s.\n\nA visita acabou às cinco\"."},
	},
	Letter:  "caldeirao",
	mystery: queueMystery,
	Objects: slices.Concat(ticketObjects(), jellyObjects(), heartObjects(), laughObjects(), []Object{
		place(0, "roll-call", kindClue, "a lista de chamada", 2.7, 1.11, 1.85),
		place(0, "crossword", kindClue, "as palavras cruzadas", 1.3, 0.05, 9.4),
		place(0, "dessert-spoon", kindClue, "a colher de sobremesa", 19.2, 0.96, 13.3),
		place(0, "menu", kindClue, "o cardápio", 22.7, 0.79, 9.1),
		place(-1, "heart-strip", kindClue, "o eletrocardiograma", 17, 1.01, 1),
		place(-1, "visitor-badge", kindClue, "o crachá de visita", 22.8, 0.05, 12.3),
	}),
}

func queueMystery(d *draw) {
	d.queue()
	d.jelly()
	d.heart()
	d.laughter()
}
