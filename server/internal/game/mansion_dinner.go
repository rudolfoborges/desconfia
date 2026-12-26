package game

// O segundo enredo da mansão, O jantar do general: os enigmas, onde cada um fica, as opções e as pistas do crime.
// O que é sorteado fica em mansion_dinner_mystery.go.

var dinnerPlot = Plot{
	ID:   "jantar",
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
		"porta-porao": {puzzleSeats},
		"porta-sotao": {puzzleBand},
	},
	Questions: dinnerQuestions,
	Clues:     dinnerClues,
	Letter:    "caldeirao",
	slots:     dinnerSlots(),
	mystery:   dinnerMystery,
	Objects: []Object{
		place(1, kindSeats, kindSeats, "o plano da mesa", 17.25, 0.84, 8.7),
		place(0, kindDisc, kindDisc, "o gramofone", 21.1, 1, 6.65),
		place(0, kindPiano, kindPiano, "o piano", 9.6, 1, 18.55),
		place(-1, kindTray, kindTray, "a bandeja", 7.5, 0.5, 18.9),
		place(0, kindTable, kindTable, "a mesa de jantar", 4.6, 0.85, 17.1),

		// Pistas do crime: uma de cada lado do enigma, para cada pessoa que ajudou achar a sua
		place(1, "cartao", kindClue, "o cartão rasgado", 18.4, 0.86, 9.1),
		place(1, "guardanapo", kindClue, "o guardanapo rabiscado", 13.18, 1.5, 9.9),
		place(0, "disco", kindClue, "a capa do disco", 23.82, 1.6, 6.7),
		place(0, "partitura", kindClue, "a partitura manchada", 10.82, 1.5, 18),
		place(-1, "rotulo", kindClue, "o rótulo do vinho", 6.18, 1.5, 17.6),
		place(0, "cardapio", kindClue, "o cardápio corrigido", 0.18, 1.5, 17.6),
	},
}

var dinnerQuestions = []Question{
	{ID: "quem", Label: "Quem", Options: []string{"o general", "a soprano", "o dentista", "a sogra", "o bispo", "o mágico"}},
	{ID: "onde", Label: "Onde", Options: []string{"na adega", "no sótão", "na despensa", "na galeria", "no quarto da condessa", "debaixo da mesa"}},
	{ID: "como", Label: "Como", Options: []string{"com um pudim envenenado", "com uma rolha de champanhe", "com um lustre solto", "com uma torta na cara", "com uma piada mortal", "com uma espinha de peixe"}},
}

var dinnerClues = []Clue{
	{ID: "cartao", Label: "Cartão rasgado", Puzzle: puzzleSeats, Question: "quem", clears: true,
		text: "Um cartão de lugar, com a letra do assassino: \"Para a sobremesa, contar só com %s.\n\nOs outros três, só se sobrar pudim\"."},
	{ID: "guardanapo", Label: "Guardanapo rabiscado", Puzzle: puzzleSeats, Question: "onde", clears: true,
		text: "\"Já experimentei cair morto %s. Ficou sem graça nos três.\n\nMelhor procurar um canto com mais drama.\""},
	{ID: "partitura", Label: "Partitura manchada", Puzzle: puzzleBand, Question: "como", clears: true,
		text: "Entre as notas, alguém escreveu: \"desisti de matar %s.\n\nNos ensaios, a vítima bateu palmas e pediu bis\"."},
	{ID: "disco", Label: "Capa do disco", Puzzle: puzzleBand, Question: "quem",
		text: "Grandes sucessos do velório, volume 2. Na dedicatória, três nomes: %s.\n\n\"Um de vocês vai inspirar o volume 3. Com carinho, o assassino.\""},
	{ID: "rotulo", Label: "Rótulo do vinho", Puzzle: puzzleToast, Question: "onde",
		text: "\"Vinho tinto, encorpado, com notas de susto. Servir em um destes lugares: %s.\n\nAcompanha uma vítima, que já vai estar deitada.\""},
	{ID: "cardapio", Label: "Cardápio corrigido", Puzzle: puzzleToast, Question: "como",
		text: "O assassino riscou o cardápio inteiro e anotou no pé da página: \"hoje, um convidado sai de cena de um destes jeitos: %s.\n\nTaxa de serviço não inclusa\"."},
}
