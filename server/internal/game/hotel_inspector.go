package game

import "slices"

// O quarto enredo do hotel, Hóspede secreto: um inspetor disfarçado avalia o hotel, e o assassino quer cinco estrelas.

var inspectorPlot = Plot{
	ID:   "inspetor",
	Name: "Hóspede secreto",
	Puzzles: []Puzzle{
		{ID: puzzleBill, Label: "Conta", Clues: "papéis",
			Goal: "Achem os recibos do frigobar nos quartos e a tabela de preços no térreo. Somem tudo e digitem o total no caixa da recepção."},
		{ID: puzzleGhost, Label: "Inspetor",
			Goal: "Um pergunta ao papagaio do restaurante como é o inspetor. Outro abre o livro de hóspedes, no primeiro andar, e avisa quando ele mentiu."},
		{ID: puzzleStamps, Label: "Formulário", Clues: "avisos", Needs: []string{puzzleBill},
			Goal: "Levem a reclamação da recepção a cada carimbo, na ordem dos avisos, e entreguem na mesa do gerente. Quem carimba uma vez passa o papel."},
		{ID: puzzleBoard, Label: "Letreiro", Clues: "letras", Needs: []string{puzzleGhost, puzzleStamps},
			Goal: "Achem as letras da nota do hotel. Na sala da caldeira, todos empurram o mesmo ímã para escrever no letreiro."},
	},
	doors: map[string][]string{
		"porta-servico":  {puzzleBill},
		"porta-caldeira": {puzzleGhost},
	},
	Questions: []Question{
		{ID: "quem", Label: "Quem", Options: []string{"o gerente", "a inspetora", "o contador", "a crítica", "o encanador", "o papagaio"}},
		{ID: "onde", Label: "Onde", Options: []string{"na copa", "no restaurante", "no elevador", "no quarto 206", "na lavanderia", "na recepção"}},
		{ID: "como", Label: "Como", Options: []string{"com um travesseiro duro", "com um chuveiro gelado", "com café requentado", "com uma toalha em forma de cisne", "com um ar-condicionado assassino", "com uma pesquisa de satisfação"}},
	},
	Clues: []Clue{
		{ID: "nota-fiscal", Label: "Nota fiscal", Puzzle: puzzleBill, Question: "quem", clears: true,
			text: "No rodapé da nota: \"Isentos de taxa e de morte: %s.\n\nOs demais pagam no check-out\"."},
		{ID: "cofrinho", Label: "Envelope do caixa", Puzzle: puzzleBill, Question: "onde",
			text: "\"Orçamento da limpeza pesada, para um destes lugares: %s.\n\nMandar a conta para a vítima, se ela atender.\""},
		{ID: "pena", Label: "Pena do papagaio", Puzzle: puzzleGhost, Question: "quem",
			text: "O papagaio repetiu a noite toda: \"adeus, %s, adeus!\".\n\nUm deles vai mesmo. Os outros dois ele só não suporta."},
		{ID: "cracha", Label: "Crachá trocado", Puzzle: puzzleGhost, Question: "como", clears: true,
			text: "Atrás do crachá: \"Itens reprovados na inspeção, por falta de emoção: matar %s.\n\nRefazer com capricho\"."},
		{ID: "protocolo", Label: "Protocolo carimbado", Puzzle: puzzleStamps, Question: "onde", clears: true,
			text: "\"Pedido de crime indeferido %s, por falta de alvará.\n\nTentar em outro setor, com firma reconhecida.\""},
		{ID: "formulario-azul", Label: "Formulário azul", Puzzle: puzzleStamps, Question: "como",
			text: "\"Descreva o incidente. Marcado com um xis, a caneta: %s.\n\nObservação: só um deles vai acontecer. Hoje.\""},
	},
	Letter:  kindBoard,
	slots:   slices.Concat(receiptSlots, priceSlots, noticeSlots, serviceWordSlots, boilerWordSlots),
	mystery: inspectorMystery,
	Objects: []Object{
		place(0, kindTill, kindTill, "o caixa", 3, 1.2, 2.8),
		place(0, kindBall, kindBall, "o papagaio", 2.2, 1.4, 14.6),
		place(1, kindAlbum, kindAlbum, "o livro de hóspedes", 25.5, 1, 3),
		place(-1, kindBoard, kindBoard, "o letreiro", 24.2, 1.1, 8.8),
		place(0, kindNotary, kindNotary, "a mesa do gerente", 14.2, 0.86, 5.8),

		place(0, "carimbo-cozinha", kindStamp, "o carimbo da cozinheira", 15.4, 0.95, 13.1),
		place(0, "carimbo-esqui", kindStamp, "o carimbo do instrutor", 24.9, 0.5, 7.98),
		place(1, "carimbo-camareira", kindStamp, "o carimbo da camareira", 9.07, 0.85, 8.2),
		place(2, "carimbo-spa", kindStamp, "o carimbo da massagista", 17.7, 0.85, 8.2),
		place(-1, "carimbo-lavanderia", kindStamp, "o carimbo do lavadeiro", 6.7, 1, 7.4),
		place(-1, "carimbo-caldeira", kindStamp, "o carimbo do foguista", 19.6, 1, 6.6),

		place(0, "nota-fiscal", kindClue, "a nota fiscal", 6.2, 1.15, 2.8),
		place(0, "cofrinho", kindClue, "o envelope", 0.18, 1.5, 1.4),
		place(0, "pena", kindClue, "a pena do papagaio", 1, 0.05, 13.4),
		place(1, "cracha", kindClue, "o crachá", 25.82, 1.5, 1.6),
		place(0, "protocolo", kindClue, "o protocolo", 15.2, 0.86, 6),
		place(-1, "formulario-azul", kindClue, "o formulário azul", 14.6, 1.4, 15.82),
	},
}

var receiptSlots = []Object{
	slot(1, 0.4, 0.8, 8.3), slot(1, 13.4, 0.8, 8.3), slot(1, 22.07, 0.8, 8.3), slot(1, 6.3, 0.62, 9.5),
	slot(2, 4.73, 0.8, 8.3), slot(2, 9.07, 0.8, 8.3), slot(2, 13.4, 0.8, 8.3), slot(2, 23.6, 0.62, 9.5), slot(2, 1.97, 0.62, 9.5),
}
var priceSlots = []Object{slot(0, 9.2, 0.92, 9), slot(0, 4.4, 0.86, 11.7), slot(0, 12.82, 1.5, 10), slot(0, 18.42, 1.5, 10.4)}
var noticeSlots = []Object{
	slot(0, 0.18, 1.5, 9.4), slot(0, 14, 0.86, 5.3), slot(0, 25.82, 1.5, 11), slot(0, 25.82, 1.5, 6), slot(0, 10.8, 1.5, 15.82), slot(0, 7.6, 0.86, 12.6),
	slot(1, 0.18, 1.5, 1.4), slot(1, 14, 1.5, 4.02), slot(1, 25.82, 1.5, 6.4), slot(2, 25.82, 1.5, 2), slot(2, 0.18, 1.5, 6.6), slot(2, 14, 1.5, 4.02), slot(2, 9.6, 1.5, 4.02),
}
var serviceWordSlots = []Object{slot(-1, 6.18, 1.5, 2), slot(-1, 13.2, 1.5, 5.32), slot(-1, 15.82, 1.5, 6.4), slot(-1, 18, 1.5, 15.82)}
var boilerWordSlots = []Object{slot(-1, 25.82, 1.5, 7.4), slot(-1, 17.4, 1.5, 11.82), slot(-1, 22, 1.5, 11.82)}

var hotelStations = []station{
	{"carimbo-cozinha", "a cozinheira", false}, {"carimbo-esqui", "o instrutor", false}, {"carimbo-camareira", "a camareira", false},
	{"carimbo-spa", "a massagista", false}, {"carimbo-lavanderia", "o lavadeiro", true}, {"carimbo-caldeira", "o foguista", true},
}
var guestNames = []string{
	"Senhor Bigorna", "Dona Etelvina", "Professor Pudim", "Madame Lurdes", "Capitão Gelo", "Seu Valdir", "Doutora Neide", "Conde Farofa",
	"Irmã Clotilde", "Maestro Tuba", "Tia Jurema", "Lorde Chinelo", "Dona Pipoca", "Seu Nivaldo",
}
var gradeWords = []string{"RUIM", "FRIO", "MOFO", "XODO", "OTIMO", "CHATO", "BREGA", "LINDO", "PIADA", "DUVIDA", "CAFONA", "GELADO", "BARATO", "MEDIDA", "PULGAS"}
var gradeTitles = []string{"Bilhete do inspetor", "Rascunho da avaliação", "Guardanapo sigiloso", "Anotação no espelho", "Verso do cartão", "Caderneta molhada"}

func inspectorMystery(d *draw) {
	rooms, tables := deal(d.r, receiptSlots), deal(d.r, priceSlots)
	d.bill(tables, rooms)
	d.ghosts(guestNames)
	notices, service, boiler := deal(d.r, noticeSlots), deal(d.r, serviceWordSlots), deal(d.r, boilerWordSlots)
	d.stamps(hotelStations, notices, stampTitles)
	d.word(gradeWords, func(i int) Object {
		return []func() Object{service, boiler, notices, notices, service, tables}[i]()
	}, gradeTitles, "Nota final para o letreiro do hotel.\n\nA %s letra é %s.")
	d.letter(tables(), pick(d.r, hotelDecoys))
	d.thing(slot(0, 13.9, 1.0, 5.4), paperID, kindItem, "a reclamação")
}
