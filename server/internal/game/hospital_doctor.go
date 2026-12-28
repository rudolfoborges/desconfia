package game

import "slices"

// The third plot of the hospital: the killer opened a practice, and there is a single name on the agenda.

var doctorPlot = Plot{
	ID:   "doctor",
	Name: "O doutor da vez",
	Puzzles: []Puzzle{
		{ID: puzzleCotton, Label: "Algodão no ouvido", Clues: "consultas",
			Goal: "Quem senta na triagem não ouve ninguém. Leiam a ficha da recepção e mostrem a queixa com gestos, na frente do paciente."},
		{ID: puzzleTube, Label: "Correio de tubo", Clues: "cápsulas",
			Goal: "Mandem as cápsulas da recepção até o andar de cima. Em cada desvio, a placa diz quais cores alguém precisa virar na hora."},
		{ID: puzzleSleeper, Label: "Sonâmbulo", Needs: []string{puzzleCotton},
			Goal: "Levem o paciente do subsolo até a maca da câmara fria. Ele anda reto e só vira, sempre para a direita, quando bate em algo."},
		{ID: puzzleMummy, Label: "Múmia", Clues: "voltas", Needs: []string{puzzleTube, puzzleSleeper},
			Goal: "Desenrolem a múmia do centro cirúrgico: cada um segura uma ponta e anda em volta das colunas, no sentido das setas."},
	},
	doors: map[string][]string{
		"door-basement": {puzzleCotton},
		"door-upper":    {puzzleTube},
	},
	cleared: slices.Concat(shelvesAway(aisleFirst), airlockAway()),
	Questions: []Question{
		{ID: "quem", Label: "Quem", Options: []string{"a secretária", "o dentista", "a massagista", "o professor de anatomia", "o vendedor de convênio", "o paciente da hora marcada"}},
		{ID: "onde", Label: "Onde", Options: []string{"na diretoria", "na fisioterapia", "no raio X", "no quarto 4", "na recepção", "na lavanderia"}},
		{ID: "como", Label: "Como", Options: []string{"com uma consulta de cinco minutos", "com um martelinho no joelho", "com uma massagem profunda", "com uma segunda opinião", "com uma dieta sem sal", "com a conta do convênio"}},
	},
	Clues: []Clue{
		{ID: "appointment-card", Label: "Cartão de consulta", Puzzle: puzzleCotton, Question: "quem", clears: true,
			text: "No verso do cartão: \"faltaram à consulta e não viram nada: %s.\n\nCobramos assim mesmo\"."},
		{ID: "prescription", Label: "Receita", Puzzle: puzzleCotton, Question: "onde",
			text: "A única linha legível da receita: \"aconteceu em um destes lugares: %s.\n\nO resto está em letra de médico\"."},
		{ID: "rubber-stamp", Label: "Carimbo", Puzzle: puzzleTube, Question: "como", clears: true,
			text: "Na borracha do carimbo, ao contrário: \"não foi %s.\n\nIsso o convênio não cobre\"."},
		{ID: "magazine", Label: "Revista", Puzzle: puzzleTube, Question: "quem",
			text: "Rabiscado na revista de 1997: \"quem fez aquilo ainda arrancou a página do bolo. É um destes: %s.\n\nEra de cenoura\"."},
		{ID: "slipper", Label: "Pantufa", Puzzle: puzzleSleeper, Question: "onde", clears: true,
			text: "Costurado na sola da pantufa: \"passei dormindo e não havia nada %s.\n\nSó a minha canela\"."},
		{ID: "sleep-diary", Label: "Diário do sono", Puzzle: puzzleSleeper, Question: "como",
			text: "Na última página do diário: \"acordei com o barulho, e foi um destes: %s.\n\nVirei para o outro lado\"."},
	},
	Letter:  "caldeirao",
	mystery: doctorMystery,
	Objects: slices.Concat(tubeObjects(), nightDoorObjects(), []Object{
		place(0, kindConsult, kindConsult, "a cadeira do paciente", 13.15, 0.95, 2.05),
		place(0, kindFile, kindFile, "a ficha da recepção", 3.2, 1.15, 1.85),
		place(2, kindMummy, kindMummy, "a múmia", 20.2, 1.05, 3.9),

		place(0, "appointment-card", kindClue, "o cartão de consulta", 7.6, 0.05, 12.6),
		place(0, "prescription", kindClue, "a receita", 10.6, 0.7, 0.6),
		place(1, "rubber-stamp", kindClue, "o carimbo", 7, 1.01, 13.2),
		place(1, "magazine", kindClue, "a revista", 4.4, 0.86, 6.7),
		place(-1, "slipper", kindClue, "a pantufa", 17.4, 0.05, 12.6),
		place(-1, "sleep-diary", kindClue, "o diário do sono", 16, 0.05, 3),
	}),
}

func doctorMystery(d *draw) {
	d.consult()
	d.tube()
	d.sleeper()
	d.mummy()
}
