package game

import "slices"

// O segundo enredo do hotel, O abominável homem das neves: o assassino quer pôr a culpa em um iéti.

var yetiPlot = Plot{
	ID:   "neve",
	Name: "O abominável homem das neves",
	Puzzles: []Puzzle{
		{ID: puzzlePhoto, Label: "Foto", Clues: "fotos",
			Goal: "Na sala de esqui, um fica na câmera e vê a pose do folheto. Os outros vão para as marcas e viram para onde ele mandar."},
		{ID: puzzlePet, Label: "Pinguim",
			Goal: "O pinguim fugiu da cozinha com uma chave no bico. Ele corre sempre pelo mesmo caminho: um espanta, outro espera na próxima parada."},
		{ID: puzzleLoad, Label: "Picolé", Needs: []string{puzzlePhoto},
			Goal: "Um hóspede congelou no depósito. Dois levam ele até a lareira da recepção, juntos e sem correr. O elevador ajuda."},
		{ID: puzzleStew, Label: "Fondue", Clues: "páginas", Needs: []string{puzzlePet, puzzleLoad},
			Goal: "Achem as páginas da receita e joguem os ingredientes na panela da cozinha, na ordem."},
	},
	doors: map[string][]string{
		"porta-servico":  {puzzlePhoto},
		"porta-caldeira": {puzzlePet},
	},
	Questions: []Question{
		{ID: "quem", Label: "Quem", Options: []string{"a alpinista", "o guia", "o fotógrafo", "a bióloga", "o repórter", "o vendedor de picolé"}},
		{ID: "onde", Label: "Onde", Options: []string{"no restaurante", "no freezer", "na sala de esqui", "no quarto 203", "no elevador", "no depósito de malas"}},
		{ID: "como", Label: "Como", Options: []string{"com uma pegada gigante", "com uma bola de neve", "com um gorro apertado", "com um trenó sem freio", "com um picolé vencido", "com um uivo no ouvido"}},
	},
	Clues: []Clue{
		{ID: "negativo", Label: "Foto tremida", Puzzle: puzzlePhoto, Question: "quem", clears: true,
			text: "No verso da foto: \"O iéti não gosta de carne dura. Pode soltar %s.\n\nAssinado: o iéti, com a mesma letra do assassino\"."},
		{ID: "pegada", Label: "Pegada de papelão", Puzzle: puzzlePhoto, Question: "onde",
			text: "Na sola de papelão, um lembrete: \"deixar pegadas em um destes lugares: %s.\n\nPisar forte. Rosnar um pouco\"."},
		{ID: "sardinha", Label: "Lata de sardinha", Puzzle: puzzlePet, Question: "como", clears: true,
			text: "Riscado na tampa da lata: \"o pinguim viu e já avisou que ninguém acredita se for %s.\n\nFicar com os clássicos\"."},
		{ID: "gravata", Label: "Gravata-borboleta", Puzzle: puzzlePet, Question: "quem",
			text: "Costurado por dentro: \"Para o enterro de um destes: %s.\n\nO pinguim já vai vestido\"."},
		{ID: "gelo", Label: "Papel no gelo", Puzzle: puzzleLoad, Question: "onde", clears: true,
			text: "O papel saiu do gelo junto com o hóspede: \"tentei congelar gente %s. Não pega.\n\nProcurar um canto com mais corrente de ar\"."},
		{ID: "cachecol", Label: "Cachecol com bolso", Puzzle: puzzleLoad, Question: "como",
			text: "No bolso do cachecol: \"o plano para hoje é um destes: %s.\n\nDepois, soltar um pelo branco na cena e chorar de susto\"."},
	},
	Letter:  "caldeirao",
	slots:   slices.Concat(penguinStops, fonduePages, coldServiceItems, boilerItems, hotelItems),
	mystery: yetiMystery,
	Objects: slices.Concat([]Object{
		place(0, kindCamera, kindCamera, "a câmera", 23, 1.3, 6.2),
		place(0, kindStand, kindStand, "a lareira", 8, 0.4, 1.7),

		place(0, "negativo", kindClue, "a foto tremida", 25.6, 1.2, 5.4),
		place(0, "pegada", kindClue, "a pegada de papelão", 20.8, 0.05, 2),
		place(0, "sardinha", kindClue, "a lata de sardinha", 15.4, 0.95, 13.1),
		place(0, "gravata", kindClue, "a gravata-borboleta", 4.2, 0.86, 11.7),
		place(-1, "gelo", kindClue, "o papel no gelo", 25.6, 0.05, 4),
		place(0, "cachecol", kindClue, "o cachecol", 6.8, 1.4, 0.25),
	}, photoMarks),
}

var photoMarks = []Object{
	place(0, "posicao-1", kindMark2, "a marca 1", 21.5, 0, 1.6), place(0, "posicao-2", kindMark2, "a marca 2", 22.9, 0, 1.6), place(0, "posicao-3", kindMark2, "a marca 3", 24.3, 0, 1.6),
	place(0, "posicao-4", kindMark2, "a marca 4", 21.5, 0, 3.2), place(0, "posicao-5", kindMark2, "a marca 5", 22.9, 0, 3.2), place(0, "posicao-6", kindMark2, "a marca 6", 24.3, 0, 3.2),
}

var penguinStops = spots(0, 10.6, 3.6, 2, 7.4, 2, 10.4, 10.4, 10.6, 16, 11, 21, 11, 22.8, 5.6, 16.6, 4.4)
var fonduePages = []Object{
	slot(1, 0.4, 0.8, 8.3), slot(1, 13.4, 0.8, 8.3), slot(1, 22.07, 0.8, 8.3), slot(2, 4.73, 0.8, 8.3), slot(2, 17.7, 0.8, 8.3), slot(2, 9.07, 0.8, 8.3),
	slot(0, 2.6, 1.12, 2.8), slot(0, 9.2, 0.92, 9), slot(1, 25.82, 1.5, 1.2), slot(2, 0.18, 1.5, 3),
}
var coldServiceItems = []Object{slot(-1, 16.9, 0, 1.4), slot(-1, 7, 0, 3.4), slot(-1, 14.8, 0, 14.6), slot(-1, 12.6, 0, 6.6)}
var boilerItems = []Object{slot(-1, 25, 0, 8.4), slot(-1, 17, 0, 10.8), slot(-1, 23.4, 0, 6.4), slot(-1, 18.2, 0, 6.6)}
var hotelItems = []Object{
	slot(0, 1, 0, 0.9), slot(0, 19.3, 0, 6.6), slot(0, 25.2, 0, 1), slot(0, 1, 0, 15), slot(0, 25.3, 0, 13.3), slot(0, 9.4, 0, 15.2),
	slot(1, 9.2, 0, 0.7), slot(1, 18.3, 0, 9.3), slot(1, 25.4, 0, 6), slot(2, 25.3, 0, 0.8), slot(2, 3.4, 0, 6.2), slot(2, 12, 0, 6),
}

var fondueParts = []ingredient{
	{"queijo", "o queijo", "quem tem mais buraco do que assunto"},
	{"chocolate", "o chocolate", "quem derrete na mão e nunca chega à boca certa"},
	{"luva", "a luva de lã", "quem tem cinco dedos e nenhum osso"},
	{"cenoura", "a cenoura", "o nariz de quem não consegue respirar"},
	{"peixe", "o peixe", "o que o pinguim jura que não comeu"},
	{"esqui", "o esqui", "quem só desce, e sempre com um irmão gêmeo"},
	{"pantufa", "a pantufa", "quem mora embaixo da cama e trabalha de manhã"},
	{"gelo-seco", "o cubo de gelo", "quem fica mais magro a cada minuto fora da dieta"},
}

func yetiMystery(d *draw) {
	d.photo()
	d.pet("o pinguim", penguinStops, 5)
	d.load(slot(-1, 23, 0, 2.6), "o hóspede congelado")
	at := deal(d.r, fonduePages)
	d.recipe("Receita da fondue", fondueParts, at, coldServiceItems, boilerItems, hotelItems)
	jokes := d.r.Perm(len(hotelDecoys))
	d.letter(at(), hotelDecoys[jokes[0]])
	d.letter(at(), hotelDecoys[jokes[1]])
}
