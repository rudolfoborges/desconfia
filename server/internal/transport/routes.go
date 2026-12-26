// Package transport é a borda com o navegador: rotas HTTP, WebSocket e o formato das mensagens.
package transport

import (
	"encoding/json"
	"errors"
	"net/http"
	"net/url"
	"path/filepath"
	"slices"

	"desconfia/server/internal/rooms"
)

// Options é o que muda de um lugar para outro.
type Options struct {
	WebDir  string   // o jogo compilado; quando a página fica em outro lugar, pode não existir
	ICE     []string // servidores que ajudam as vozes de duas casas diferentes a se encontrarem
	Origins []string // outros endereços de onde a página pode chamar a API, como desconfia.exemplo.com
}

type api struct {
	hub *rooms.Hub
	Options
}

// NewHandler monta as rotas da API e entrega o jogo compilado.
func NewHandler(hub *rooms.Hub, o Options) http.Handler {
	a, webDir := &api{hub, o}, o.WebDir
	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/rooms", a.createRoom)
	mux.HandleFunc("GET /api/voz", a.voice)
	mux.HandleFunc("GET /ws", a.connect)
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) { w.Write([]byte("ok")) })
	// O link da sala abre a mesma página; o código é lido no navegador.
	mux.HandleFunc("GET /s/{code}", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-cache")
		http.ServeFile(w, r, filepath.Join(webDir, "index.html"))
	})
	files := http.FileServer(http.Dir(webDir))
	mux.HandleFunc("GET /", func(w http.ResponseWriter, r *http.Request) {
		// Imagem e som mantêm o nome quando são refeitos: o navegador confere antes de usar a cópia dele.
		w.Header().Set("Cache-Control", "no-cache")
		files.ServeHTTP(w, r)
	})
	return a.allow(mux)
}

// allow deixa a página que está em outro endereço ler as respostas da API.
func (a *api) allow(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Add("Vary", "Origin")
		origin := r.Header.Get("Origin")
		if u, err := url.Parse(origin); err == nil && slices.Contains(a.Origins, u.Host) {
			w.Header().Set("Access-Control-Allow-Origin", origin)
		}
		next.ServeHTTP(w, r)
	})
}

func (a *api) createRoom(w http.ResponseWriter, req *http.Request) {
	code, err := a.hub.Create(req.URL.Query().Get("cenario"))
	switch {
	case errors.Is(err, rooms.ErrScenario):
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	case err != nil:
		http.Error(w, err.Error(), http.StatusServiceUnavailable)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"code": code})
}

func (a *api) voice(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string][]string{"ice": append([]string{}, a.ICE...)})
}
