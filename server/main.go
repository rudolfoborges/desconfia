// Servidor do (Des)Confia. Aqui só se lê a configuração e se montam as peças.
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
	addr := flag.String("addr", envOr("ADDR", ":"+envOr("PORT", "8080")), "endereço para escutar")
	web := flag.String("web", envOr("WEB_DIR", "../web/dist"), "pasta com o jogo compilado")
	minutes := flag.Float64("minutos", game.Default.Duration/60, "duração da partida")
	first := flag.Float64("primeira", game.Default.FirstPass, "segundos até o assassino aparecer pela primeira vez")
	ice := flag.String("ice", envOr("ICE", ""), "servidores STUN e TURN da voz, separados por vírgula; vazio basta na mesma rede")
	origins := flag.String("origens", envOr("ORIGINS", ""), "endereços de onde a página chama a API, separados por vírgula; vazio basta quando este servidor entrega a página")
	flag.Parse()
	stopMonitor := monitor.Start(os.Getenv("SENTRY_DSN"))
	fail := func(what string, err error) {
		slog.Error(what, "erro", err)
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
		slog.Info("(Des)Confia no ar", "endereco", *addr)
		if err := server.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
			fail("the server did not stay up", err)
		}
	}()
	<-quit.Done()

	// Outro servidor vai assumir: grava as partidas antes de soltar as pessoas.
	ctx, cancel := context.WithTimeout(context.Background(), 8*time.Second)
	defer cancel()
	hub.Close(ctx)
	server.Shutdown(ctx)
	stopMonitor()
}

// openStore liga no banco de DATABASE_URL. Sem ela, as salas vivem só na memória.
func openStore() (rooms.Store, error) {
	url := os.Getenv("DATABASE_URL")
	if url == "" {
		slog.Warn("sem DATABASE_URL: as partidas somem se o servidor reiniciar")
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
