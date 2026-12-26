package game

import (
	"fmt"
	"math/rand/v2"
	"slices"
	"strings"
)

// O que muda a cada partida no Jantar do general: convidados, música, receita e onde cada achado aparece.

// Fofocas: no térreo, longe do quarto do general.
var gossipSlots = []Object{
	slot(0, 4.5, 0.86, 4.8), slot(0, 9.6, 0.95, 10.45), slot(0, 14.4, 0.95, 10.45), slot(0, 3.9, 0.86, 16.1), slot(0, 16, 0.96, 16.1),
	slot(0, 13.8, 1.35, 0.68), slot(0, 17.4, 1.35, 0.68), slot(0, 21.0, 1.35, 0.68), slot(0, 17.2, 1.35, 2.92),
}

// Páginas da receita: quase todas no andar de cima, longe da cozinha.
var recipeSlots = []Object{
	slot(1, 6.1, 0.86, 12.4), slot(1, 0.6, 0.66, 10.4), slot(1, 2, 0.76, 9.1), slot(1, 23.4, 0.66, 10.4), slot(1, 18.2, 1.35, 12.32),
	slot(1, 8.45, 0.96, 7.72), slot(1, 22.6, 0.76, 9.1), slot(0, 15.8, 1.35, 6.78), slot(0, 22.3, 0.95, 13.5),
}

// Ingredientes: pelo chão, onde dá para tropeçar.
var cellarItemSlots = []Object{slot(-1, 10, 0, 18.6), slot(-1, 18.6, 0, 9), slot(-1, 23, 0, 14), slot(-1, 7.2, 0, 9.2)}
var atticItemSlots = []Object{slot(2, 9.2, 0, 5.2), slot(2, 13, 0, 0.9), slot(2, 23, 0, 7.4), slot(2, 17.6, 0, 7.6)}
var itemSlots = []Object{
	slot(0, 1.1, 0, 0.9), slot(0, 7.6, 0, 9.2), slot(0, 13.2, 0, 9.3), slot(0, 23, 0, 9.2), slot(0, 2.4, 0, 12.3),
	slot(0, 1, 0, 18.9), slot(0, 13.6, 0, 19.3), slot(1, 6.4, 0, 0.7), slot(1, 23, 0, 3.2), slot(1, 4.4, 0, 12.3), slot(1, 9, 0, 12.2), slot(1, 22.6, 0, 12.2),
}

func dinnerSlots() []Object {
	return slices.Concat(gossipSlots, recipeSlots, cellarItemSlots, atticItemSlots, itemSlots)
}

// ingredients são as coisas que podem ir na sopa. O desenho de cada uma fica no navegador, com o mesmo ID.
var ingredients = []struct{ id, label, riddle string }{
	{"dentadura", "a dentadura", "quem sorri o tempo todo e não tem rosto"},
	{"abacaxi", "o abacaxi", "quem tem coroa, espinho e nenhum súdito"},
	{"pato", "o pato", "quem anda igual ao general e fala mais claro"},
	{"meia", "a meia furada", "quem perdeu o par e ganhou um buraco"},
	{"bigode", "o bigode", "o que o general perde quando espirra"},
	{"coroa", "a coroa", "o que a condessa só tira para o banho, e olhe lá"},
	{"caveira", "a caveira", "quem levou o regime longe demais"},
	{"guarda-chuva", "o guarda-chuva", "o que só some em dia de chuva"},
}

var gossipLines = map[string][]string{
	gossipNext: {
		"%[1]s fica logo ao lado %[4]s, na cadeira mais perto da porta. Assim, quando o assunto acabar, dá para fugir.",
		"Quero %[3]s logo ao lado %[4]s, e do lado da porta. Os dois roncam no mesmo tom.",
	},
	gossipApart: {
		"%[1]s e %[2]s não podem sentar lado a lado. Da última vez, sobrou para o lustre.",
		"Nunca ponham %[3]s ao lado %[4]s. Ainda tem purê na cortina.",
	},
	gossipGap: {
		"Entre %[3]s e %[2]s vai uma pessoa só. Ela ainda não foi avisada.",
		"Uma cadeira, e só uma, separa %[3]s e %[2]s. É a distância de um garfo.",
	},
	gossipFirst: {
		"%[1]s na cadeira da ponta, ao lado da porta. É quem some na hora da conta.",
	},
	gossipLast: {
		"%[1]s na cadeira da ponta, ao lado do piano. Alguém tem que abafar aquilo.",
	},
	gossipInner: {
		"%[1]s não fica em nenhuma ponta. Da última vez, caiu e levou a toalha junto.",
		"Nada de pôr %[3]s em uma das pontas. A cadeira de lá já foi consertada duas vezes.",
	},
	gossipSide: {
		"%[1]s senta mais perto da porta do que %[2]s. Tem a ver com feijão.",
		"Entre a porta e %[2]s, em qualquer cadeira, quero %[3]s. Serve de para-vento.",
	},
}

var gossipTitles = []string{"Fofoca da cozinha", "Recado do general", "Bilhete do garçom", "Caderninho da intriga", "Conversa ouvida atrás da porta", "Lista de inimizades"}

var decoyNotes = []page{
	{Title: "Convite do jantar", Text: "Traje de gala. Favor chegar com fome e sair com vida, na medida do possível."},
	{Title: "Regras do general à mesa", Text: "Cotovelos fora da mesa. Dentes dentro da boca. Medalhas não são talheres."},
	{Title: "Reclamação do garçom", Text: "Servi à esquerda e fui vaiado. Servi à direita e fui vaiado. Hoje eu sirvo de longe, jogando."},
	{Title: "Bilhete preso na torneira", Text: "Não beba. Não lave. Não pergunte."},
	{Title: "Página de outra receita", Text: "Bolo de ontem: pegue o bolo de anteontem e espere."},
}

func dinnerMystery(r *rand.Rand, people int) (Mystery, []Object) {
	m := Mystery{pages: map[string]page{}, answers: map[string]string{}}
	size := chestSize(people)

	// Quem veio jantar, na ordem das opções do crime, que não entrega nada
	names := dinnerQuestions[0].Options
	invited := r.Perm(len(names))[:size]
	slices.Sort(invited)
	for _, i := range invited {
		m.guests = append(m.guests, names[i])
	}
	var list []gossip
	m.seats, list = drawSeats(r, size)
	m.answers[puzzleSeats] = "Da porta para o piano, a mesa era " + m.seating() + "."

	type find struct {
		at Object
		page
	}
	var finds []find
	put := func(o Object, p page) {
		o.Kind, o.Label = kindLetter, "um papel"
		finds = append(finds, find{o, p})
	}
	downstairs, upstairs := deal(r, gossipSlots), deal(r, recipeSlots)
	titles, joke, used := r.Perm(len(gossipTitles)), r.Perm(len(decoyNotes)), map[string]int{}
	for i, f := range list {
		lines := gossipLines[f.kind]
		line := lines[used[f.kind]%len(lines)]
		used[f.kind]++
		a, b := m.guests[f.a], m.guests[f.b]
		put(downstairs(), page{gossipTitles[titles[i]], fill4(line, a, b), puzzleSeats, true})
	}
	put(downstairs(), decoyNotes[joke[0]])
	put(downstairs(), decoyNotes[joke[1]])

	pantry := make([]Object, len(ingredients))
	riddles, labels := map[string]string{}, map[string]string{}
	for i, in := range ingredients {
		pantry[i] = Object{ID: in.id, Label: in.label}
		riddles[in.id], labels[in.id] = in.riddle, in.label
	}
	var items []Object
	m.recipe, items = drawRecipe(r, pantry, size, cellarItemSlots, atticItemSlots, itemSlots)
	order := make([]string, size)
	for i, id := range m.recipe {
		order[i] = labels[id]
		put(upstairs(), page{"Receita da sopa, página " + fmt.Sprint(i+1), fmt.Sprintf(
			"%s ingrediente: %s.\n\nMexa sem olhar para dentro.", capital(ordinals[i]), riddles[id]), puzzleStew, true})
	}
	put(upstairs(), decoyNotes[joke[2]])
	m.answers[puzzleStew] = "A sopa levava, nesta ordem, " + listed(order) + "."

	m.keys = r.Perm(len(beasts))

	// Embaralha antes de dar nome, para o número não entregar qual achado vale.
	r.Shuffle(len(finds), func(i, j int) { finds[i], finds[j] = finds[j], finds[i] })
	objects := make([]Object, len(finds))
	for i, f := range finds {
		f.at.ID = fmt.Sprintf("achado-%d", i)
		m.pages[f.at.ID], objects[i] = f.page, f.at
	}
	return m, append(objects, items...)
}

// fill4 escreve a fofoca: %[1]s é a pessoa a no começo da frase, %[2]s é b, %[3]s é a no meio e %[4]s é "de b".
func fill4(line, a, b string) string {
	text := strings.NewReplacer("%[1]s", capital(a), "%[2]s", b, "%[3]s", a, "%[4]s", of(b)).Replace(line)
	return "\"" + text + "\""
}
