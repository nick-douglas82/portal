.PHONY: up down

up:
	cd portal-api && ./vendor/bin/sail up -d
	cd portal-frontend && docker compose up

down:
	cd portal-api && ./vendor/bin/sail down
	cd portal-frontend && docker compose down
