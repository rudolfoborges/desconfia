package game

// The mansion's third plot, O testamento da condessa: she died of boredom, and the family came to see what was left.
// What is drawn is in mansion_will_mystery.go.

var willPlot = Plot{
	ID:   "will",
	Name: "O testamento da condessa",
	Puzzles: []Puzzle{
		{ID: puzzleFace, Label: "Retrato",
			Goal: "Um abre o medalhão no quarto da condessa e descreve o herdeiro. Outro monta o rosto no cavalete da biblioteca."},
		{ID: puzzlePet, Label: "Poodle",
			Goal: "O poodle da condessa engoliu uma chave. Ele foge sempre pelo mesmo caminho: um espanta, outro espera na próxima parada."},
		{ID: puzzleLoad, Label: "Caixão", Needs: []string{puzzleFace},
			Goal: "Dois pegam o caixão no porão e levam até a biblioteca. Juntos, sem correr, porque ela está ouvindo."},
		{ID: puzzleStamps, Label: "Cartório", Clues: "avisos", Needs: []string{puzzlePet, puzzleLoad},
			Goal: "Levem o testamento da escrivaninha a cada carimbo, na ordem dos avisos, e registrem na mesa do hall. Quem carimba uma vez passa o papel."},
	},
	doors: map[string][]string{
		"door-cellar": {puzzleFace},
		"door-attic":  {puzzlePet},
	},
	Questions: []Question{
		{ID: "who", Label: "Quem", Options: []string{"a sobrinha", "o cunhado", "a governanta", "o tabelião", "o primo distante", "a noiva do primo"}},
		{ID: "where", Label: "Onde", Options: []string{"no hall", "na cozinha", "no banheiro", "na adega", "no sótão", "no quarto do general"}},
		{ID: "how", Label: "Como", Options: []string{"com um selo envenenado", "com um carimbo de ferro", "com um chá de cadeira", "com um abraço de tia", "com uma estátua de bronze", "com um boleto vencido"}},
	},
	Clues: []Clue{
		{ID: "frame", Label: "Verso da moldura", Puzzle: puzzleFace, Question: "who", clears: true,
			text: "Atrás da moldura, a letra do assassino: \"Já herdei bastante %s.\n\nDesses três, só sobrou dívida\"."},
		{ID: "mirror", Label: "Bilhete no espelho", Puzzle: puzzleFace, Question: "where",
			text: "\"Lembrete: hoje alguém recebe a herança mais cedo, em um destes lugares: %s.\n\nLevar lenço. Para limpar a cena, não para chorar.\""},
		{ID: "collar", Label: "Coleira do poodle", Puzzle: puzzlePet, Question: "who",
			text: "Gravado na plaquinha: \"Se me encontrar, devolva a um destes: %s.\n\nUm deles não vai estar em condições de assinar o recibo\"."},
		{ID: "bone", Label: "Osso com um recado", Puzzle: puzzlePet, Question: "how", clears: true,
			text: "O osso está enrolado em um papel: \"Descartado por falta de verba: matar %s.\n\nO inventário já saiu caro\"."},
		{ID: "strap", Label: "Etiqueta do caixão", Puzzle: puzzleLoad, Question: "where", clears: true,
			text: "\"Reserva para dois. O segundo hóspede não vem de nenhum destes lugares: %s.\n\nPrefere cama perto da janela.\""},
		{ID: "funeral-wreath", Label: "Coroa de flores", Puzzle: puzzleLoad, Question: "how",
			text: "Na faixa da coroa: \"Com saudade antecipada. Você vai partir de um destes jeitos: %s.\n\nDa família, que não quis rachar as flores\"."},
	},
	Letter:  kindNotary,
	slots:   willSlots(),
	mystery: willMystery,
	Objects: []Object{
		place(1, kindLocket, kindLocket, "o medalhão da condessa", 6.4, 0.9, 12.35),
		place(0, kindEasel, kindEasel, "o cavalete", 12.75, 1.2, 2.1),
		place(0, kindStand, kindStand, "o lugar do caixão", 21.6, 0.5, 8.6),
		place(0, kindNotary, kindNotary, "a mesa do tabelião", 4.5, 0.86, 4.8),

		place(1, "stamp-general", kindStamp, "o carimbo do general", 17.25, 0.9, 8.7),
		place(1, "stamp-countess", kindStamp, "o carimbo da condessa", 0.6, 0.7, 10.4),
		place(1, "stamp-plumber", kindStamp, "o carimbo do encanador", 8.45, 1, 8.4),
		place(0, "stamp-cook", kindStamp, "o carimbo da cozinheira", 15.4, 1, 16.1),
		place(2, "stamp-bat", kindStamp, "o carimbo do morcego", 15.5, 0.9, 4.9),
		place(-1, "stamp-rat", kindStamp, "o carimbo do rato", 7, 0.9, 15),

		place(0, "frame", kindClue, "o verso da moldura", 12.2, 1.5, 3.4),
		place(1, "mirror", kindClue, "o bilhete no espelho", 7.82, 1.5, 10.8),
		place(0, "collar", kindClue, "a coleira do poodle", 14.4, 0.95, 10.45),
		place(0, "bone", kindClue, "o osso", 1.1, 0.1, 7.5),
		place(-1, "strap", kindClue, "a etiqueta do caixão", 23.82, 1.5, 13),
		place(0, "funeral-wreath", kindClue, "a coroa de flores", 23.82, 1.5, 8.7),
	},
}
