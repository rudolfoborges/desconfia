package game

// The hotel's third plot, O casamento na nevasca: the couple has arrived, and somebody will not get to throw the rice.

var weddingPlot = Plot{
	ID:   "wedding",
	Name: "O casamento na nevasca",
	Puzzles: []Puzzle{
		{ID: puzzleWake, Label: "Despertar", Clues: "acordados",
			Goal: "Só o quadro de chaves da recepção mostra qual padrinho perdeu a hora. Um avisa, e os outros correm para acordar no quarto certo."},
		{ID: puzzleFace, Label: "Retrato",
			Goal: "A noiva sumiu. Um abre o medalhão no quarto 206 e descreve. Outro monta o rosto no cavalete do restaurante."},
		{ID: puzzleToast, Label: "Bolo", Needs: []string{puzzleWake},
			Goal: "Levem o bolo do depósito até a mesa do restaurante. Sem correr, e com alguém do lado. O elevador ajuda."},
		{ID: puzzleDance, Label: "Valsa", Needs: []string{puzzleFace, puzzleToast},
			Goal: "Um lê os passos da valsa na sala da caldeira. Outro para em cima de cada desenho do tapete do restaurante, na ordem."},
	},
	doors: map[string][]string{
		"door-service": {puzzleWake},
		"door-boiler":  {puzzleFace},
	},
	Questions: []Question{
		{ID: "who", Label: "Quem", Options: []string{"o noivo", "a noiva", "o padre", "a sogra", "o padrinho", "a daminha"}},
		{ID: "where", Label: "Onde", Options: []string{"na recepção", "na cozinha", "na lavanderia", "na copa", "no quarto 105", "no corredor"}},
		{ID: "how", Label: "Como", Options: []string{"com um buquê explosivo", "com arroz cru", "com um véu comprido", "com um discurso do tio", "com um bolo de três dias", "com uma valsa sem fim"}},
	},
	Clues: []Clue{
		{ID: "loose-necktie", Label: "Gravata esquecida", Puzzle: puzzleWake, Question: "who", clears: true,
			text: "Preso na gravata, um recado: \"Na lista de sobreviventes já estão %s.\n\nO buffet só fechou para esse tanto\"."},
		{ID: "garter", Label: "Lista de padrinhos", Puzzle: puzzleWake, Question: "where",
			text: "No pé da lista: \"depois do brinde, atrair a vítima para um destes lugares: %s.\n\nDizer que é para a foto\"."},
		{ID: "invitation", Label: "Convite rasgado", Puzzle: puzzleFace, Question: "who",
			text: "\"Convidamos para a cerimônia e, em seguida, para o velório de um destes: %s.\n\nTraje: o mesmo.\""},
		{ID: "veil", Label: "Véu com um bilhete", Puzzle: puzzleFace, Question: "how", clears: true,
			text: "Alfinetado no véu: \"No ensaio, ninguém morreu %s.\n\nO padre até pediu mais um pedaço\"."},
		{ID: "cake-topper", Label: "Noivinhos do bolo", Puzzle: puzzleToast, Question: "where", clears: true,
			text: "Embaixo dos noivinhos, um papel com glacê: \"não dá para matar ninguém %s.\n\nTem parente demais passando\"."},
		{ID: "serviette", Label: "Guardanapo com batom", Puzzle: puzzleToast, Question: "how",
			text: "\"Se alguém tiver algo contra, que caia agora, de um destes jeitos: %s.\n\nOu cale-se para sempre, que dá no mesmo.\""},
	},
	Letter:  kindTable,
	slots:   weddingJokes,
	mystery: weddingMystery,
	Objects: []Object{
		place(0, kindKeys, kindKeys, "o quadro de chaves", 3.6, 1.6, 0.2),
		place(2, kindLocket, kindLocket, "o medalhão da noiva", 22.07, 0.9, 8.2),
		place(0, kindEasel, kindEasel, "o cavalete", 1, 1.2, 9.4),
		place(-1, kindTray, kindTray, "o bolo", 22.8, 0.5, 3.4),
		place(0, kindTable, kindTable, "a mesa do bolo", 4.6, 0.85, 12.2),
		place(-1, kindSteps, kindSteps, "o livro de valsas", 24.6, 1, 6.6),

		place(0, "loose-necktie", kindClue, "a gravata", 6.2, 1.15, 2.8),
		place(1, "garter", kindClue, "a lista de padrinhos", 25.82, 1.5, 2),
		place(0, "invitation", kindClue, "o convite rasgado", 0.18, 1.5, 10.8),
		place(2, "veil", kindClue, "o véu", 25.7, 1.6, 6.2),
		place(0, "cake-topper", kindClue, "os noivinhos", 7.6, 0.86, 11.7),
		place(-1, "serviette", kindClue, "o guardanapo", 25.82, 1.5, 3.4),
	},
}

var weddingJokes = []Object{
	slot(0, 2.6, 1.12, 2.8), slot(0, 15.2, 0.86, 6), slot(0, 25, 0.5, 7.9), slot(1, 9.07, 0.8, 8.3), slot(1, 22.07, 0.8, 8.3), slot(2, 0.4, 0.8, 8.3),
}

var weddingDecoys = []page{
	{Title: "Votos do noivo", Text: "Prometo amar, respeitar e lavar a louça. A última parte está riscada."},
	{Title: "Lista de presentes", Text: "Liquidificador, liquidificador, liquidificador, machado. Quem deu o machado não assinou."},
	{Title: "Discurso do tio", Text: "Página 1 de 48. Bom, quem me conhece sabe que eu sou de poucas palavras."},
}

func weddingMystery(d *draw) {
	d.wake()
	d.portrait()
	d.dance(slot(0, 10.6, 0, 11.6))
	at, jokes := deal(d.r, weddingJokes), d.r.Perm(len(weddingDecoys))
	d.letter(at(), weddingDecoys[jokes[0]])
	d.letter(at(), weddingDecoys[jokes[1]])
	d.letter(at(), pick(d.r, hotelDecoys))
}
