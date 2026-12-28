package game

import "slices"

// The hotel's first plot, Check-out definitivo: a guest is about to settle the bill ahead of time.

var checkoutPlot = Plot{
	ID:   "checkout",
	Name: "Check-out definitivo",
	Puzzles: []Puzzle{
		{ID: puzzleOrder, Label: "Serviço",
			Goal: "Um atende o telefone da recepção e conta o pedido. Outro monta a bandeja na cozinha e leva ao quarto certo, sem derrubar."},
		{ID: puzzleTwins, Label: "Quartos",
			Goal: "Cada quarto do segundo andar deveria ser igual ao de baixo. Pendurem a plaquinha nos diferentes e toquem a campainha do primeiro andar."},
		{ID: puzzleSocks, Label: "Meias", Clues: "pares", Needs: []string{puzzleOrder},
			Goal: "Na lavanderia, cada um abre uma máquina e diz a meia que viu. Duas iguais abertas ao mesmo tempo: gritem que é par."},
		{ID: puzzleBoiler, Label: "Caldeira", Needs: []string{puzzleTwins, puzzleSocks},
			Goal: "Um lê o ponteiro da caldeira. Os outros abrem e fecham os aquecedores pelo hotel, até a pressão parar no verde."},
	},
	doors: map[string][]string{
		"door-service": {puzzleOrder},
		"door-boiler":  {puzzleTwins},
	},
	Questions: []Question{
		{ID: "who", Label: "Quem", Options: []string{"o recepcionista", "a camareira", "o instrutor de esqui", "a hóspede do 101", "o cozinheiro", "o pinguim"}},
		{ID: "where", Label: "Onde", Options: []string{"na recepção", "na sala de esqui", "na cozinha", "no corredor", "na lavanderia", "no elevador"}},
		{ID: "how", Label: "Como", Options: []string{"com um esqui", "com uma toalha molhada", "com uma fondue fervendo", "com um boneco de neve", "com um aquecedor quebrado", "com um travesseiro"}},
	},
	Clues: []Clue{
		{ID: "docket", Label: "Comanda manchada", Puzzle: puzzleOrder, Question: "who", clears: true,
			text: "No verso da comanda, a letra do assassino: \"Gorjeta para %s.\n\nEsses três ficam vivos, porque ainda me devem troco\"."},
		{ID: "door-notice", Label: "Aviso de não perturbe", Puzzle: puzzleOrder, Question: "where",
			text: "\"Não perturbe. Estou medindo o tapete, para ver se cabe um corpo, em um destes lugares: %s.\n\nTrês sacos de lixo já foram.\""},
		{ID: "crooked-picture", Label: "Bilhete atrás do quadro", Puzzle: puzzleTwins, Question: "how", clears: true,
			text: "\"Testei no 204 e ninguém percebeu a diferença. Risquei da lista: %s.\n\nSobraram os que fazem barulho.\""},
		{ID: "spare-key", Label: "Chave de outro quarto", Puzzle: puzzleTwins, Question: "who",
			text: "Na plaquinha da chave: \"Cópia para visitar, de madrugada, um destes: %s.\n\nTrazer pantufa, que o piso range\"."},
		{ID: "pocket", Label: "Papel do bolso", Puzzle: puzzleSocks, Question: "where", clears: true,
			text: "O papel foi lavado e centrifugado, mas ainda dá para ler: \"não serve %s.\n\nMuita testemunha, e uma delas é uma meia\"."},
		{ID: "clothes-tag", Label: "Etiqueta de lavagem", Puzzle: puzzleSocks, Question: "how",
			text: "\"Não torcer. Não passar. A mancha saiu de um destes jeitos: %s.\n\nPara a próxima, usar avental.\""},
	},
	Letter:  kindBoiler,
	slots:   slices.Concat(checkoutJokes),
	mystery: checkoutMystery,
	Objects: slices.Concat([]Object{
		place(0, kindPhone, kindPhone, "o telefone da recepção", 5.4, 1.15, 2.8),
		place(0, kindCounter, kindCounter, "a bancada das bandejas", 15.9, 1, 13),
		place(1, kindBuzzer, kindBuzzer, "a campainha do gerente", 25.8, 1.2, 2.2),
		place(-1, kindBoiler, kindBoiler, "o ponteiro da caldeira", 21, 1.3, 7.35),

		place(0, "docket", kindClue, "a comanda", 14.9, 0.95, 13.15),
		place(1, "door-notice", kindClue, "o aviso de não perturbe", 12.2, 1.3, 4),
		place(2, "crooked-picture", kindClue, "o bilhete atrás do quadro", 0.18, 1.5, 2.8),
		place(1, "spare-key", kindClue, "a chave perdida", 24.4, 0.05, 3.4),
		place(-1, "pocket", kindClue, "o papel do bolso", 15.8, 1.4, 10.6),
		place(-1, "clothes-tag", kindClue, "a etiqueta de lavagem", 11.8, 1.6, 10.45),
	}, signs(), washers(), heaters),
}

func signs() []Object {
	var list []Object
	for n := 1; n <= twinRooms; n++ {
		_, middle := hotelRoom(n)
		o := place(2, signID(n), kindSign, "a plaquinha", middle+1.15, 1.3, roomsAt-0.2)
		o.Label = "a plaquinha do 20" + signID(n)[len("sign-"):]
		list = append(list, o)
	}
	return list
}

// washers are six machines on each side of the laundry.
func washers() []Object {
	var list []Object
	for i := range 6 {
		list = append(list, place(-1, washerID(i+1), kindWasher, "a máquina de lavar", 6.9, 0.6, 6.8+0.8*float64(i)))
	}
	for i := range 6 {
		list = append(list, place(-1, washerID(i+7), kindWasher, "a máquina de lavar", 8.6+0.8*float64(i), 0.6, 15.1))
	}
	return list
}

var heaters = []Object{
	place(0, "heater-1", kindHeater, "o aquecedor da recepção", 0.25, 0.5, 7.9),
	place(0, "heater-2", kindHeater, "o aquecedor do restaurante", 0.25, 0.5, 12.4),
	place(0, "heater-3", kindHeater, "o aquecedor da sala de esqui", 25.75, 0.5, 1.4),
	place(1, "heater-4", kindHeater, "o aquecedor do primeiro andar", 25.75, 0.5, 3.3),
	place(2, "heater-5", kindHeater, "o aquecedor do segundo andar", 0.25, 0.5, 1.2),
	place(-1, "heater-6", kindHeater, "o aquecedor da lavanderia", 15.75, 0.5, 11.4),
}

var checkoutJokes = []Object{
	slot(0, 2.6, 1.12, 2.8), slot(0, 6.4, 0.86, 11.7), slot(0, 25, 0.5, 7.9), slot(1, 0.4, 0.8, 8.3), slot(2, 13.4, 0.8, 8.3),
}

func checkoutMystery(d *draw) {
	d.twins(roomDecor)
	d.socks([]int{8, 8, 8, 10, 10, 12}[min(5, d.people-1)])
	ids := make([]string, 0, len(heaters))
	for _, i := range d.r.Perm(len(heaters))[:chestSize(d.people)] {
		ids = append(ids, heaters[i].ID)
	}
	slices.Sort(ids)
	d.boiler(ids)
	at, jokes := deal(d.r, checkoutJokes), d.r.Perm(len(hotelDecoys))
	for _, i := range jokes[:3] {
		d.letter(at(), hotelDecoys[i])
	}
}

// hotelDecoys are hotel papers that help with nothing, in any plot.
var hotelDecoys = []page{
	{Title: "Avaliação de hóspede", Text: "Duas estrelas. A cama é ótima, mas alguém bateu na porta à meia-noite com um machado e nem trouxe toalha."},
	{Title: "Cardápio de travesseiros", Text: "Pena de ganso. Pena de pato. Pena de quem dorme no 203."},
	{Title: "Regras da piscina", Text: "O hotel não tem piscina. Favor devolver a boia."},
	{Title: "Previsão do tempo", Text: "Hoje: neve. Amanhã: neve. Depois de amanhã: neve, com chance de vítima."},
	{Title: "Senha do wi-fi", Text: "A senha é a mesma do ano passado. Ninguém lembra a do ano passado."},
	{Title: "Aviso da camareira", Text: "Encontrei quatro meias e nenhum pé. Não quero explicações."},
}
