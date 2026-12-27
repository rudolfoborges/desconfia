package internal

import (
	"go/parser"
	"go/token"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"testing"
)

// Cada camada só conhece a de dentro. Aqui fica o que cada uma não pode importar.
var forbidden = map[string][]string{
	"game":      {"encoding/json", "net", "time", "database", "log", "os", "github.com", "desconfia/server/internal/monitor", "desconfia/server/internal/rooms", "desconfia/server/internal/storage", "desconfia/server/internal/transport"},
	"rooms":     {"encoding/json", "net", "database", "github.com", "desconfia/server/internal/monitor", "desconfia/server/internal/storage", "desconfia/server/internal/transport"},
	"storage":   {"net", "desconfia/server/internal/monitor", "desconfia/server/internal/transport"},
	"transport": {"database", "github.com/jackc", "desconfia/server/internal/monitor", "desconfia/server/internal/storage"},
	"monitor":   {"database", "github.com/jackc", "desconfia/server/internal/game", "desconfia/server/internal/rooms", "desconfia/server/internal/storage", "desconfia/server/internal/transport"},
}

func TestLayersOnlyLookInward(t *testing.T) {
	for layer, banned := range forbidden {
		files, _ := filepath.Glob(filepath.Join(layer, "*.go"))
		if len(files) == 0 {
			t.Errorf("%s: nenhum arquivo", layer)
		}
		for _, file := range files {
			if strings.HasSuffix(file, "_test.go") {
				continue
			}
			code, err := parser.ParseFile(token.NewFileSet(), file, nil, parser.ImportsOnly)
			if err != nil {
				t.Fatal(err)
			}
			for _, i := range code.Imports {
				path, _ := strconv.Unquote(i.Path.Value)
				if slices.ContainsFunc(banned, func(b string) bool { return path == b || strings.HasPrefix(path, b+"/") }) {
					t.Errorf("%s não pode importar %s", file, path)
				}
			}
		}
	}
}
