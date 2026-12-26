package game

import (
	"fmt"
	"math/rand/v2"
	"strings"
)

// O que muda a cada partida no Crime à meia-noite: respostas, textos e onde cada achado aparece.

func slot(f int, x, y, z float64) Object { return Object{F: f, X: x, Y: y, Z: z} }

// Livros: a maior parte na biblioteca, e alguns esquecidos pela casa.
var shelfSlots = []Object{
	slot(0, 13.8, 1.35, 0.68), slot(0, 15.6, 1.35, 0.68), slot(0, 17.4, 1.35, 0.68),
	slot(0, 19.2, 1.35, 0.68), slot(0, 21.0, 1.35, 0.68), slot(0, 22.6, 1.35, 0.68),
	slot(0, 15.8, 1.35, 3.58), slot(0, 17.2, 1.35, 2.92),
	slot(0, 15.8, 1.35, 6.78), slot(0, 16.8, 1.35, 6.12),
}

var strayBookSlots = []Object{
	slot(0, 4.5, 0.86, 4.8), slot(0, 9.6, 0.95, 10.45), slot(0, 14.4, 0.95, 10.45),
	slot(0, 5.5, 0.86, 16.7), slot(0, 16, 0.96, 16.1),
}

// Cartas: as da condessa ficam no quarto dela; as do general, no dele ou no banheiro.
var countessSlots = []Object{slot(1, 6.1, 0.86, 12.4), slot(1, 0.6, 0.66, 10.4), slot(1, 2, 0.76, 9.1)}
var generalSlots = []Object{slot(1, 17.4, 0.86, 8.8), slot(1, 23.4, 0.66, 10.4), slot(1, 8.45, 0.96, 7.72), slot(1, 18.2, 1.35, 12.32)}

// Rabiscos na parede. Um sempre fica no porão, para ninguém abrir a arca antes de descer.
var cellarMarkSlots = []Object{slot(-1, 12.3, 1.5, 8.18), slot(-1, 6.18, 1.5, 17), slot(-1, 23.82, 1.5, 16.5)}
var markSlots = []Object{
	slot(0, 0.18, 1.5, 7.55), slot(0, 8, 1.5, 9.82), slot(0, 16.2, 1.5, 9.82), slot(0, 23.82, 1.5, 8.6), slot(0, 2, 1.5, 12.82),
	slot(0, 10.82, 1.5, 14.3), slot(0, 0.18, 1.5, 18.6), slot(0, 11.18, 1.5, 14.2), slot(0, 23.82, 1.5, 14.4),
	slot(1, 15.5, 1.5, 0.18), slot(1, 23.82, 1.5, 3), slot(1, 0.18, 1.5, 5.4), slot(1, 8.18, 1.5, 10.6), slot(1, 23.82, 1.5, 6),
}

func crimeSlots() []Object {
	var all []Object
	for _, list := range [][]Object{shelfSlots, strayBookSlots, countessSlots, generalSlots, cellarMarkSlots, markSlots} {
		all = append(all, list...)
	}
	return all
}

var verses = []struct{ name, verse string }{
	{"coruja", "a coruja pia"},
	{"lua", "a lua sobe"},
	{"chave", "a chave gira"},
	{"rosa", "a rosa murcha"},
}

// symbolNames segue a ordem dos desenhos de web/public/img/simbolo-*.jpg.
var symbolNames = [symbolCount]string{"uma dentadura", "um abacaxi", "um pato", "uma meia furada", "um bigode", "uma coroa", "uma caveira", "um guarda-chuva"}

var ordinals = []string{"primeiro", "segundo", "terceiro", "quarto", "quinto", "sexto"}

var decoyBooks = []page{
	{Title: "Manual do mordomo inocente", Text: "Capítulo 1: não corra. Capítulo 2: não ria. Capítulo 3: esconda melhor o candelabro."},
	{Title: "Sopas para dias de tempestade", Text: "Alguém arrancou a página do ingrediente secreto e escreveu: \"melhor nem saber\"."},
	{Title: "Como fingir que leu este livro", Text: "Balance a cabeça devagar e diga: \"interessante\". Funciona com quase tudo nesta casa."},
	{Title: "Memórias de um tapete", Text: "Dia 4.380: pisaram em mim de novo. Dia 4.381: hoje eu derrubo alguém."},
	{Title: "Armários: um guia de hospedagem", Text: "Pontos fortes: silencioso e central. Pontos fracos: a porta só abre por fora."},
	{Title: "Etiqueta para assassinos", Text: "Bata antes de entrar. Limpe os pés. Nunca, jamais, tropece na frente das visitas."},
}

var decoyLetters = []page{
	{Title: "Carta da condessa ao encanador", Text: "Prezado, a banheira voltou a cantar de madrugada. Desta vez, desafinada."},
	{Title: "Bilhete do general para si mesmo", Text: "Lembrar onde enterrei o tesouro. Lembrar se enterrei o tesouro. Comprar pão."},
	{Title: "Conta de luz", Text: "Terceiro aviso. O porão gasta sozinho mais que a rua inteira. Favor desligar o que quer que esteja lá."},
	{Title: "Convite para o baile", Text: "Traje de gala. Favor não convidar o senhor do machado: da última vez, ele pisou no pé de todo mundo."},
}

// deal embaralha os lugares e entrega um de cada vez.
func deal(r *rand.Rand, slots []Object) func() Object {
	order, next := r.Perm(len(slots)), 0
	return func() Object {
		next++
		return slots[order[next-1]]
	}
}

func crimeMystery(r *rand.Rand, people int) (Mystery, []Object) {
	m := Mystery{pages: map[string]page{}, answers: map[string]string{}}
	type find struct {
		at Object
		page
	}
	var finds []find
	put := func(o Object, kind, label string, p page) {
		o.Kind, o.Label = kind, label
		finds = append(finds, find{o, p})
	}
	clue := func(puzzle, title, text string) page { return page{title, text, puzzle, true} }

	safeMystery(r, &m, put, clue)
	clockMystery(r, &m, put, clue)
	chestMystery(r, people, &m, put, clue)

	// Embaralha antes de dar nome, para o número não entregar qual achado vale.
	r.Shuffle(len(finds), func(i, j int) { finds[i], finds[j] = finds[j], finds[i] })
	objects := make([]Object, len(finds))
	for i, f := range finds {
		f.at.ID = fmt.Sprintf("achado-%d", i)
		m.pages[f.at.ID], objects[i] = f.page, f.at
	}
	return m, objects
}

type placer func(o Object, kind, label string, p page)
type clueMaker func(puzzle, title, text string) page

// safeMystery espalha os quatro números do cofre. Um deles fica sempre fora da biblioteca.
func safeMystery(r *rand.Rand, m *Mystery, put placer, clue clueMaker) {
	shelf, stray := deal(r, shelfSlots), deal(r, strayBookSlots)
	order, away := r.Perm(len(verses)), r.IntN(len(verses))
	digits := make([]int, len(verses))
	for i, v := range verses {
		digits[i] = r.IntN(10)
		at := shelf
		if i == away {
			at = stray
		}
		put(at(), kindBook, "um livro", clue(puzzleSafe, "O livro da "+v.name,
			fmt.Sprintf("No desenho da %s, o mordomo rabiscou um número bem grande: %d.", v.name, digits[i])))
	}
	lines := make([]any, 0, len(order))
	for _, i := range order {
		m.code += fmt.Sprint(digits[i])
		lines = append(lines, verses[i].verse)
	}
	funny := r.Perm(len(decoyBooks))
	put(stray(), kindBook, "um livro", decoyBooks[funny[0]])
	for _, d := range funny[1:5] {
		put(shelf(), kindBook, "um livro", decoyBooks[d])
	}
	m.pages[kindPoem] = page{Title: "Um quadro com um poema", helps: puzzleSafe, Text: fmt.Sprintf(
		"Primeiro %s, depois %s. Em seguida %s e, por fim, %s.\n\nO mordomo rabisca os números, lê pela casa toda e nunca devolve os livros.", lines...)}
	m.pages[kindSafe] = page{Title: "Bilhete dentro do cofre",
		Text: "Aqui estava a chave do sótão, e agora ela é de vocês.\n\nLá em cima está escuro como bolso de general. Sem a luz do porão, nem eu subo."}
	m.answers[puzzleSafe] = "O código do cofre era " + m.code + "."
}

// clockMystery divide a hora em duas cartas: a condessa viu o ponteiro pequeno, e o general viu o grande.
func clockMystery(r *rand.Rand, m *Mystery, put placer, clue clueMaker) {
	hour, five := r.IntN(12), 1+r.IntN(11) // nunca em ponto, para o ponteiro pequeno ficar entre dois números
	m.hands = 60*hour + 5*five
	number := func(n int) string { return hourNames[n%12] }
	lady, sir := deal(r, countessSlots), deal(r, generalSlots)
	put(lady(), kindLetter, "uma carta", clue(puzzleClock, "Diário da condessa", fmt.Sprintf(
		"O relógio do hall parou no susto. Só reparei no ponteiro pequeno: já tinha passado do %s e ainda não tinha chegado no %s.\n\nO grande eu não vi. O general estava na frente, como sempre.",
		masculine(number(hour)), masculine(number(hour+1)))))
	put(sir(), kindLetter, "uma carta", clue(puzzleClock, "Relatório do general", fmt.Sprintf(
		"Às tantas da noite, o relógio do hall foi abatido. O ponteiro grande tombou bem em cima do %s.\n\nO pequeno não foi localizado. A condessa diz que viu.", masculine(number(five)))))
	funny := r.Perm(len(decoyLetters))
	put(lady(), kindLetter, "uma carta", decoyLetters[funny[0]])
	put(sir(), kindLetter, "uma carta", decoyLetters[funny[1]])
	put(sir(), kindLetter, "uma carta", decoyLetters[funny[2]])
	m.answers[puzzleClock] = "O relógio parou quando " + spokenTime(m.hands) + "."
}

// masculine troca a hora pelo número do mostrador: "duas horas", mas "o ponteiro no dois".
func masculine(n string) string {
	switch n {
	case "uma":
		return "um"
	case "duas":
		return "dois"
	}
	return n
}

func chestMystery(r *rand.Rand, people int, m *Mystery, put placer, clue clueMaker) {
	size := chestSize(people)
	m.symbols = r.Perm(symbolCount)[:size]
	cellar, rest, below := deal(r, cellarMarkSlots), deal(r, markSlots), r.IntN(size)
	names := make([]string, size)
	for i, s := range m.symbols {
		names[i] = symbolNames[s]
		at := rest
		if i == below {
			at = cellar
		}
		put(at(), kindMark, "o rabisco", clue(puzzleChest, "Rabisco na parede", fmt.Sprintf(
			"Alguém riscou com pressa: \"o %s é %s\".", ordinals[i], symbolNames[s])))
	}
	m.answers[puzzleChest] = "A arca queria " + strings.Join(names[:size-1], ", ") + " e " + names[size-1] + "."
}
