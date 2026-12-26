package game

// O terceiro enredo da mansão, O testamento da condessa: ela morreu de tédio, e a família veio ver se sobrou algo.
// O que é sorteado fica em mansion_will_mystery.go.

var willPlot = Plot{
	ID:   "testamento",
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
		"porta-porao": {puzzleFace},
		"porta-sotao": {puzzlePet},
	},
	Questions: []Question{
		{ID: "quem", Label: "Quem", Options: []string{"a sobrinha", "o cunhado", "a governanta", "o tabelião", "o primo distante", "a noiva do primo"}},
		{ID: "onde", Label: "Onde", Options: []string{"no hall", "na cozinha", "no banheiro", "na adega", "no sótão", "no quarto do general"}},
		{ID: "como", Label: "Como", Options: []string{"com um selo envenenado", "com um carimbo de ferro", "com um chá de cadeira", "com um abraço de tia", "com uma estátua de bronze", "com um boleto vencido"}},
	},
	Clues: []Clue{
		{ID: "moldura", Label: "Verso da moldura", Puzzle: puzzleFace, Question: "quem", clears: true,
			text: "Atrás da moldura, a letra do assassino: \"Já herdei bastante %s.\n\nDesses três, só sobrou dívida\"."},
		{ID: "espelho", Label: "Bilhete no espelho", Puzzle: puzzleFace, Question: "onde",
			text: "\"Lembrete: hoje alguém recebe a herança mais cedo, em um destes lugares: %s.\n\nLevar lenço. Para limpar a cena, não para chorar.\""},
		{ID: "coleira", Label: "Coleira do poodle", Puzzle: puzzlePet, Question: "quem",
			text: "Gravado na plaquinha: \"Se me encontrar, devolva a um destes: %s.\n\nUm deles não vai estar em condições de assinar o recibo\"."},
		{ID: "osso", Label: "Osso com um recado", Puzzle: puzzlePet, Question: "como", clears: true,
			text: "O osso está enrolado em um papel: \"Descartado por falta de verba: matar %s.\n\nO inventário já saiu caro\"."},
		{ID: "alca", Label: "Etiqueta do caixão", Puzzle: puzzleLoad, Question: "onde", clears: true,
			text: "\"Reserva para dois. O segundo hóspede não vem de nenhum destes lugares: %s.\n\nPrefere cama perto da janela.\""},
		{ID: "coroa-flores", Label: "Coroa de flores", Puzzle: puzzleLoad, Question: "como",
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

		place(1, "carimbo-general", kindStamp, "o carimbo do general", 17.25, 0.9, 8.7),
		place(1, "carimbo-condessa", kindStamp, "o carimbo da condessa", 0.6, 0.7, 10.4),
		place(1, "carimbo-encanador", kindStamp, "o carimbo do encanador", 8.45, 1, 8.4),
		place(0, "carimbo-cozinheira", kindStamp, "o carimbo da cozinheira", 15.4, 1, 16.1),
		place(2, "carimbo-morcego", kindStamp, "o carimbo do morcego", 15.5, 0.9, 4.9),
		place(-1, "carimbo-rato", kindStamp, "o carimbo do rato", 7, 0.9, 15),

		place(0, "moldura", kindClue, "o verso da moldura", 12.2, 1.5, 3.4),
		place(1, "espelho", kindClue, "o bilhete no espelho", 7.82, 1.5, 10.8),
		place(0, "coleira", kindClue, "a coleira do poodle", 14.4, 0.95, 10.45),
		place(0, "osso", kindClue, "o osso", 1.1, 0.1, 7.5),
		place(-1, "alca", kindClue, "a etiqueta do caixão", 23.82, 1.5, 13),
		place(0, "coroa-flores", kindClue, "a coroa de flores", 23.82, 1.5, 8.7),
	},
}
