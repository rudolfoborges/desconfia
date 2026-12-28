package legacy

import (
	"encoding/json"
	"reflect"
	"testing"
)

func TestSaveRenamesIDsAndKeepsTexts(t *testing.T) {
	const before = `{"Version":1,"Plot":"jantar","Left":0.1,"Hides":["cama-204","sofa"],"Guests":["pato"],
		"Answers":{"arca":"pato"},"Lies":{"bolso":"pato"},"Clues":{"bolso":{"Title":"mesa","Text":"pato","Helps":"arca"}},
		"Players":[{"Name":"pato","Token":"relogio","Character":"atriz","Item":"pato","Plays":{"crime":2,"jantar":1}}],
		"Result":{"Answer":"pato","Crime":[{"Label":"mesa","Truth":"pato","Said":"pato"}]}}`
	const after = `{"Version":2,"Plot":"dinner","Left":0.1,"Hides":["bed-204","sofa"],"Guests":["pato"],
		"Answers":{"chest":"pato"},"Lies":{"pocket":"pato"},"Clues":{"pocket":{"Title":"mesa","Text":"pato","Helps":"chest"}},
		"Players":[{"Name":"pato","Token":"relogio","Character":"actress","Item":"duck","Plays":{"crime":2,"dinner":1}}],
		"Result":{"Answer":"pato","Crime":[{"Label":"mesa","Truth":"pato","Said":"pato"}]}}`
	got, err := Save([]byte(before))
	if err != nil {
		t.Fatal(err)
	}
	if !same(t, got, []byte(after)) {
		t.Errorf("got %s", got)
	}
	if again, err := Save(got); err != nil || string(again) != string(got) {
		t.Errorf("a room of the current version changed: %s, %v", again, err)
	}
}

func same(t *testing.T, a, b []byte) bool {
	t.Helper()
	var x, y any
	if err := json.Unmarshal(a, &x); err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal(b, &y); err != nil {
		t.Fatal(err)
	}
	return reflect.DeepEqual(x, y)
}

// A page may send any id twice through here, and the current ones have to come out the same.
func TestCurrentIDsStay(t *testing.T) {
	for before, now := range words {
		if again := ID(now); again != now {
			t.Errorf("%s became %s, and then %s", before, now, again)
		}
	}
}
