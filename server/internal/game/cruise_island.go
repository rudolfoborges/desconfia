package game

// A ilha que não está no mapa: the ship ran aground where nothing exists, and the killer says he has been there before.

var islandPlot = Plot{
	ID:   "island",
	Name: "A ilha que não está no mapa",
	Puzzles: []Puzzle{
		{ID: puzzleMap, Label: "Mapa rasgado", Clues: "pedaços",
			Goal: "Os pedaços do mapa estão pelo navio, e só quem pega um vê as bordas dele. Combinem a ordem por voz e montem na mesa do salão, virado para baixo."},
		{ID: puzzleSand, Label: "Recado na areia",
			Goal: "A piscina encheu de areia. Do trampolim, uma pessoa vê o desenho que o avião entende. Quem para na areia afunda e deixa a marca. Parar de novo em cima alisa."},
		{ID: puzzleMagnet, Label: "Ímã", Clues: "peças", Needs: []string{puzzleMap},
			Goal: "Levem as peças do porão até o motor. Na casa de máquinas, as direções ficam trocadas, e a bússola da porta mostra para onde. Cano encostado, peça no chão."},
		{ID: puzzleRefloat, Label: "Desencalhe", Clues: "balanços", Needs: []string{puzzleSand, puzzleMagnet},
			Goal: "Na ponte, uma pessoa vê para que lado a maré puxa. Os outros correm juntos para esse lado do convés, cinco vezes seguidas. Quem se atrasa encalha todo mundo."},
	},
	doors: map[string][]string{
		"door-engine": {puzzleMap},
		"door-bridge": {puzzleSand},
	},
	cleared: []string{poolID},
	Questions: []Question{
		{ID: "quem", Label: "Quem", Options: []string{"o imediato", "a cartógrafa", "o pirata aposentado", "a botânica", "o guia perdido", "o papagaio do pirata"}},
		{ID: "onde", Label: "Onde", Options: []string{"na ponte de comando", "no bote", "no porão de carga", "no salão", "na cabine 2", "na recepção"}},
		{ID: "como", Label: "Como", Options: []string{"com um coco na cabeça", "com areia movediça", "com um mapa de ponta-cabeça", "com um canhão de festa", "com um caranguejo bravo", "com uma maldição parcelada"}},
	},
	Clues: []Clue{
		{ID: "postcard", Label: "Cartão-postal", Puzzle: puzzleMap, Question: "quem", clears: true,
			text: "No verso do postal: \"passamos a noite discutindo onde fica o norte: %s.\n\nNinguém saiu de perto, e ninguém acertou\"."},
		{ID: "coconut", Label: "Coco riscado", Puzzle: puzzleMap, Question: "como",
			text: "Riscado a faca no coco: \"vai ser de um destes jeitos: %s.\n\nO coco não tem nada com isso\"."},
		{ID: "bottle", Label: "Garrafa com bilhete", Puzzle: puzzleSand, Question: "quem",
			text: "No bilhete dentro da garrafa: \"socorro, um destes me deve dinheiro e está a bordo: %s.\n\nDevolvam a garrafa\"."},
		{ID: "flag", Label: "Bandeira pirata", Puzzle: puzzleSand, Question: "onde",
			text: "Bordado na bandeira: \"o tesouro da noite está em um destes lugares: %s.\n\nTesouro é modo de dizer\"."},
		{ID: "old-compass", Label: "Bússola quebrada", Puzzle: puzzleMagnet, Question: "como", clears: true,
			text: "Gravado na tampa da bússola: \"não funciona mais, já tentei: %s.\n\nA bússola também não\"."},
		{ID: "feather", Label: "Pena de papagaio", Puzzle: puzzleMagnet, Question: "onde", clears: true,
			text: "Amarrado na pena: \"o papagaio repete a noite toda que lá não acontece nada: %s.\n\nEle nunca mentiu, só exagerou\"."},
	},
	Letter:  "caldeirao",
	slots:   tornSlots,
	mystery: islandMystery,
	Objects: []Object{
		place(0, kindMapTable, kindMapTable, "a mesa do mapa", 17.7, 0.86, 1.6),

		place(2, kindSand, kindSand, "a areia", 14.1, 0, 6),
		place(2, kindSpringboard, kindSpringboard, "o trampolim", 14.1, 1, 3.6),

		place(-1, kindCompass, kindCompass, "a bússola", 17.25, 1.4, 8.7),
		place(-1, kindMotor, kindMotor, "o motor", 7.45, 1.2, 6.3),
		place(-1, "pipe-1", kindPipe, "o cano", 15.5, 0, 1.2),
		place(-1, "pipe-2", kindPipe, "o cano", 13.9, 0, 3.7),
		place(-1, "pipe-3", kindPipe, "o cano", 12.1, 0, 1.4),
		place(-1, "pipe-4", kindPipe, "o cano", 10.4, 0, 3.8),
		place(-1, "pipe-5", kindPipe, "o cano", 8.6, 0, 1.2),
		place(-1, "pipe-6", kindPipe, "o cano", 6.6, 0, 3.6),
		place(-1, "pipe-7", kindPipe, "o cano", 15.7, 0, 6.8),
		place(-1, "pipe-8", kindPipe, "o cano", 13.8, 0, 9.2),
		place(-1, "pipe-9", kindPipe, "o cano", 12, 0, 11.6),
		place(-1, "pipe-10", kindPipe, "o cano", 10.2, 0, 8.9),
		place(-1, "pipe-11", kindPipe, "o cano", 8.2, 0, 11.4),
		place(-1, "pipe-12", kindPipe, "o cano", 5.7, 0, 9.4),

		place(2, kindTide, kindTide, "o marcador da maré", 3.3, 1.1, 6),

		place(0, "postcard", kindClue, "o cartão-postal", 15.6, 0.05, 4.6),
		place(0, "coconut", kindClue, "o coco riscado", 19.4, 0.05, 6.4),
		place(2, "bottle", kindClue, "a garrafa com bilhete", 17.9, 0.05, 5.6),
		place(2, "flag", kindClue, "a bandeira pirata", 10.4, 0.05, 7.4),
		place(-1, "old-compass", kindClue, "a bússola quebrada", 18, 0.05, 5.9),
		place(-1, "feather", kindClue, "a pena de papagaio", 19.6, 0.05, 9),
	},
}
