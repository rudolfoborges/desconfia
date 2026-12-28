// The (Des)Confia server. This file only reads the settings and puts the pieces together.
package main

import (
	"context"
	crand "crypto/rand"
	"errors"
	"flag"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"desconfia/server/internal/game"
	"desconfia/server/internal/monitor"
	"desconfia/server/internal/rooms"
	"desconfia/server/internal/storage"
	"desconfia/server/internal/transport"
)

func main() {
	addr := flag.String("addr", envOr("ADDR", ":"+envOr("PORT", "8080")), "address to listen on")
	web := flag.String("web", envOr("WEB_DIR", "../web/dist"), "folder with the built game")
	minutes := flag.Float64("minutes", game.Default.Duration/60, "length of a match")
	first := flag.Float64("first", game.Default.FirstPass, "seconds until the killer shows up for the first time")
	ice := flag.String("ice", envOr("ICE", ""), "STUN and TURN servers for the voice, separated by commas; empty is enough on the same network")
	origins := flag.String("origins", envOr("ORIGINS", ""), "addresses from which the page calls the API, separated by commas; empty is enough when this server delivers the page")
	flag.Parse()
	stopMonitor := monitor.Start(os.Getenv("SENTRY_DSN"))
	fail := func(what string, err error) {
		slog.Error(what, "error", err)
		stopMonitor()
		os.Exit(1)
	}

	cfg := game.Default
	cfg.Duration = *minutes * 60
	cfg.FirstPass = *first

	store, err := openStore()
	if err != nil {
		fail("could not open the database", err)
	}
	hub := rooms.NewHub(cfg, store)
	handler := transport.NewHandler(hub, transport.Options{WebDir: *web, ICE: list(*ice), Origins: list(*origins)})
	server := &http.Server{Addr: *addr, Handler: monitor.Guard(handler), ReadHeaderTimeout: 5 * time.Second}

	quit, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	go func() {
		slog.Info("(Des)Confia is up", "address", *addr)
		if err := server.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
			fail("the server did not stay up", err)
		}
	}()
	<-quit.Done()

	// Another server is taking over: save the matches before letting go of the people.
	ctx, cancel := context.WithTimeout(context.Background(), 8*time.Second)
	defer cancel()
	hub.Close(ctx)
	server.Shutdown(ctx)
	stopMonitor()
}

// openStore connects to the database in DATABASE_URL. Without it, the rooms only live in memory.
func openStore() (rooms.Store, error) {
	url := os.Getenv("DATABASE_URL")
	if url == "" {
		slog.Warn("no DATABASE_URL: the matches are lost if the server restarts")
		return nil, nil
	}
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	store, err := storage.Open(ctx, url, crand.Text())
	if err != nil {
		return nil, err
	}
	return store, nil
}

func list(s string) []string {
	return strings.FieldsFunc(s, func(r rune) bool { return r == ',' || r == ' ' })
}

func envOr(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
