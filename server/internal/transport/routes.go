// Package transport is the edge that faces the browser: HTTP routes, WebSocket and the format of the messages.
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

// Options is what changes from one place to another.
type Options struct {
	WebDir  string   // the built game; when the page lives somewhere else, it may not exist
	ICE     []string // servers that help the voices of two different homes to find each other
	Origins []string // other addresses from which the page can call the API, such as desconfia.example.com
}

type api struct {
	hub *rooms.Hub
	Options
}

// NewHandler sets up the API routes and serves the built game.
func NewHandler(hub *rooms.Hub, o Options) http.Handler {
	a, webDir := &api{hub, o}, o.WebDir
	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/rooms", a.createRoom)
	mux.HandleFunc("GET /api/voice", a.voice)
	mux.HandleFunc("GET /api/voz", a.voice) // pages opened before the change of names
	mux.HandleFunc("GET /ws", a.connect)
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) { w.Write([]byte("ok")) })
	// The room's link opens the same page; the browser reads the code.
	mux.HandleFunc("GET /s/{code}", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-cache")
		http.ServeFile(w, r, filepath.Join(webDir, "index.html"))
	})
	files := http.FileServer(http.Dir(webDir))
	mux.HandleFunc("GET /", func(w http.ResponseWriter, r *http.Request) {
		// Images and sounds keep their names when they are redone: the browser checks before using its copy.
		w.Header().Set("Cache-Control", "no-cache")
		files.ServeHTTP(w, r)
	})
	return a.allow(mux)
}

// allow lets a page at another address read the answers of the API.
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
	code, err := a.hub.Create(req.URL.Query().Get("scenario"))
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
