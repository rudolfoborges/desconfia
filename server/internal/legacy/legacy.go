// Package legacy turns the first ids of the game, in Portuguese, into the current ones, in English.
// It serves rooms saved and pages opened before the change, so it can go once nobody is on a page that old.
package legacy

import (
	"bytes"
	_ "embed"
	"encoding/json"
	"strings"
)

//go:embed words.json
var list []byte

var words = func() (w map[string]string) {
	if err := json.Unmarshal(list, &w); err != nil {
		panic(err)
	}
	return w
}()

// longest is how many parts, between hyphens, the longest word has.
var longest = func() (n int) {
	for word := range words {
		n = max(n, strings.Count(word, "-")+1)
	}
	return n
}()

// ID is the current name of an id. An id that is already in English stays the same.
// It tries the longest word first, because "mesa-posta" is not a "mesa".
func ID(id string) string {
	parts := strings.Split(id, "-")
	var now []string
	for len(parts) > 0 {
		n := min(longest, len(parts))
		for ; n > 0; n-- {
			if word, ok := words[strings.Join(parts[:n], "-")]; ok {
				now = append(now, word)
				break
			}
		}
		if n == 0 {
			now, n = append(now, parts[0]), 1
		}
		parts = parts[n:]
	}
	return strings.Join(now, "-")
}

// texts are the fields of game.Saved for people to read, or typed by them. "O pato" is a duck there too, but in Portuguese.
var texts = map[string]bool{
	"Name": true, "Names": true, "Guests": true, "Title": true, "Text": true, "Label": true, "Truth": true, "Said": true, "Answer": true,
	"Token": true, "Creator": true, "Crowns": true, "Code": true, "Draft": true, "Word": true, "Typed": true,
}

// textsByID are the ones with an id for key and a text for value.
var textsByID = map[string]bool{"Answers": true, "Lies": true}

// Save updates a game.Saved of version 1, the last one in Portuguese. Any other goes through untouched.
func Save(data []byte) ([]byte, error) {
	var saved map[string]any
	d := json.NewDecoder(bytes.NewReader(data))
	d.UseNumber()
	if err := d.Decode(&saved); err != nil {
		return nil, err
	}
	if v, _ := saved["Version"].(json.Number); v != "1" {
		return data, nil
	}
	saved = rename(saved).(map[string]any)
	saved["Version"] = 2
	return json.Marshal(saved)
}

func rename(value any) any {
	switch v := value.(type) {
	case string:
		return ID(v)
	case []any:
		for i := range v {
			v[i] = rename(v[i])
		}
	case map[string]any:
		out := make(map[string]any, len(v))
		for key, inner := range v {
			if textsByID[key] {
				inner = renameKeys(inner)
			} else if !texts[key] {
				inner = rename(inner)
			}
			out[ID(key)] = inner
		}
		return out
	}
	return value
}

func renameKeys(value any) any {
	v, ok := value.(map[string]any)
	if !ok {
		return value
	}
	out := make(map[string]any, len(v))
	for key, inner := range v {
		out[ID(key)] = inner
	}
	return out
}
