package game

import (
	"math/rand/v2"
	"reflect"
	"testing"
	"unsafe"
)

// fill põe um valor diferente de zero em cada campo, até nos que não são exportados.
func fill(v reflect.Value, n *int) {
	*n++
	switch v.Kind() {
	case reflect.Struct:
		for i := range v.NumField() {
			f := v.Field(i)
			fill(reflect.NewAt(f.Type(), unsafe.Pointer(f.UnsafeAddr())).Elem(), n)
		}
	case reflect.Map:
		key, val := reflect.New(v.Type().Key()).Elem(), reflect.New(v.Type().Elem()).Elem()
		fill(key, n)
		fill(val, n)
		v.Set(reflect.MakeMap(v.Type()))
		v.SetMapIndex(key, val)
	case reflect.Slice:
		v.Set(reflect.MakeSlice(v.Type(), 2, 2))
		fill(v.Index(0), n)
		fill(v.Index(1), n)
	case reflect.Array:
		for i := range v.Len() {
			fill(v.Index(i), n)
		}
	case reflect.String:
		v.SetString(string(rune('a' + *n%26)))
	case reflect.Int:
		v.SetInt(int64(*n))
	case reflect.Float64:
		v.SetFloat(float64(*n) + 0.5)
	case reflect.Bool:
		v.SetBool(true)
	default:
		panic("fill não conhece " + v.Kind().String())
	}
}

// Um campo novo que Save ou Restore esquecer quebra este teste.
func TestSaveKeepsEverything(t *testing.T) {
	g, n := newTestGame(t, 2), 0
	for _, part := range []any{&g.round, &g.left, &g.nextID, &g.creator, &g.host, &g.lever, &g.hands, &g.hides, &g.peels, &g.finds, &g.mystery, &g.file, &g.done, &g.wires, &g.band, &g.stew, &g.toys, &g.killer, &g.wave, &g.outbreak, &g.result, &g.telling, &g.saboteur, &g.meeting, &g.crowns, &g.sheet, g.players[0], g.players[1]} {
		fill(reflect.ValueOf(part).Elem(), &n)
	}
	g.killer.route = g.scenario.routes[1]
	r, err := load(g.cfg, g.Save(), g.rng)
	if err != nil {
		t.Fatal(err)
	}
	was, is := reflect.ValueOf(g).Elem(), reflect.ValueOf(r).Elem()
	for i := range was.NumField() {
		name := was.Type().Field(i).Name
		switch name {
		case "rng", "scenario", "plot", "house", "base", "objects", "walks", "toHide", "out": // refeitos a partir do resto
			continue
		}
		read := func(v reflect.Value) any {
			f := v.Field(i)
			return reflect.NewAt(f.Type(), unsafe.Pointer(f.UnsafeAddr())).Elem().Interface()
		}
		if a, b := read(was), read(is); !reflect.DeepEqual(a, b) {
			t.Errorf("%s mudou:\n%+v\n%+v", name, a, b)
		}
	}
}

func TestRestoredGameGoesOn(t *testing.T) {
	g := newTestGame(t, 2)
	solveClock(g)
	find := g.finds[0].ID
	put(g, 1, find)
	g.Handle(1, Action{Kind: "use", ID: find})
	for g.killer.state != walking {
		g.Tick(dt)
	}
	saved := g.Save()
	left, doors := g.left, len(g.progress().Doors)
	for range 50 {
		g.Tick(dt) // a partida velha andar não pode mexer no retrato
	}

	r, err := Restore(g.cfg, saved, rand.New(rand.NewPCG(9, 9)))
	if err != nil {
		t.Fatal(err)
	}
	r.Tick(dt)
	if !r.paused() || r.left != left {
		t.Fatal("o tempo devia esperar as pessoas voltarem")
	}
	for i, p := range g.players {
		if id, ok := r.Join(p.name, p.token); !ok || id != g.players[i].id {
			t.Fatalf("%s voltou como %d", p.name, id)
		}
	}
	if len(r.notebook(r.player(1)).Memos) != 1 || len(r.progress().Doors) != doors || r.State().Killer == nil {
		t.Fatal("voltou sem as anotações, as portas ou o assassino")
	}
	for r.killer.state != resting {
		r.Tick(dt)
	}
	if r.left >= left {
		t.Fatal("a partida não andou")
	}
}

// As salas guardadas antes dos enredos continuam no Crime à meia-noite.
func TestSavesWithoutAPlotGoOn(t *testing.T) {
	s := newTestGame(t, 2).Save()
	s.Plot, s.Strewn, s.Players[0].Plays = "", nil, nil
	r, err := Restore(Default, s, rand.New(rand.NewPCG(1, 2)))
	if err != nil || r.plot.ID != "crime" || r.objects["relogio"].ID == "" {
		t.Fatal("a sala antiga não voltou", err)
	}
	s.Plot = "lua"
	if _, err := Restore(Default, s, nil); err != ErrSaved {
		t.Fatalf("aceitou um enredo que não existe: %v", err)
	}
}

func TestOldSavesAreRefused(t *testing.T) {
	s := newTestGame(t, 2).Save()
	s.Version--
	if _, err := Restore(Default, s, nil); err != ErrSaved {
		t.Fatalf("aceitou uma versão velha: %v", err)
	}
}
