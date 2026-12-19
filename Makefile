
#debug flags:
#a for all debugging (same as make -d and make --debug).
#b for basic debugging.
#v for slightly more verbose basic debugging.
#i for implicit rules.
#j for invocation information.
#m for information during makefile remakes.
DOCKER = docker
DOCKER_IMAGE = maxdlr/kilist-api
MAKEFLAGS += --no-print-directory -s
#MAKEFLAGS += --debug=v
# MAKEFLAGS += -s
include .env
export $(shell sed 's/=.*//' .env)
.DEFAULT_GOAL := help
#.PHONY: all
ARG=$(filter-out $@, $(MAKECMDGOALS))

define EXEC
    $(DOCKER) exec -w / $(1) $(2)
endef

MARIADB = $(call EXEC, $(DB_CONTAINER_NAME), mariadb -u root -p"root" --show-warnings -vvv -t)
MARIADB_TEST = $(call EXEC, $(DB_TEST_CONTAINER_NAME), mariadb -u root -p"root" --show-warnings -vvv -t)


prod: ## Launch production environment via Docker
	docker compose -f docker-compose.prod.yml up --build --remove-orphans --force-recreate -d

prod-down: ## Stop production environment
	docker compose -f docker-compose.prod.yml down

prod-logs: ## Show production logs
	docker compose -f docker-compose.prod.yml logs -f

release: ## Build and push the Docker image to Docker Hub (latest + commit SHA)
	@if [ -n "$$(git status --porcelain)" ]; then \
		echo "✘ Uncommitted changes: commit them first, the image is tagged with the commit SHA"; \
		exit 1; \
	fi
	@echo "Refreshing food names from Open Food Facts..."; \
	npm run --silent import:food-names \
		|| echo "⚠ Could not refresh food names: releasing with the committed list"
	@if [ -n "$$(git status --porcelain)" ]; then \
		echo "✘ Food names changed: review and commit src/api/food-bank/foodTaxonomy.generated.ts, then run make release again"; \
		exit 1; \
	fi
	@SHA=$$(git rev-parse --short HEAD); \
	echo "Releasing $(DOCKER_IMAGE):$$SHA from $$(git branch --show-current)..."; \
	docker buildx build --platform linux/amd64,linux/arm64 \
		-t $(DOCKER_IMAGE):latest -t $(DOCKER_IMAGE):$$SHA --push . \
		&& echo "✔ Pushed $(DOCKER_IMAGE):latest and $(DOCKER_IMAGE):$$SHA"

freespace: ## Delete the build output and Docker's unused build cache; keeps node_modules, images and volumes
	df -h $(HOME) | awk 'NR==2 {print "Free before: " $$4}'
	rm -rf dist
	! docker info > /dev/null 2>&1 || docker builder prune -f > /dev/null
	df -h $(HOME) | awk 'NR==2 {print "✔ Free after:  " $$4}'

pt: ## Run Posting with the project request collection
	posting --collection ./request-collection


dev: ## npm run dev for back
	make start-db
	make db-wait
	make db-drop
	make db-drop-test
	make db-create
	make db-create-test
	make dev-api

dev-api: ## npm run dev for back
	npm run dev

build: ## npm run build for back
	NODE_ENV=production npm run && npm run build

start: ## npm run start for back
	make start-db
	make db-wait
	make db-create
	make db-create-test
	make start-api

start-api: ## npm run start for back
	npm run start

start-db: ## start the database docker service
	docker compose up --remove-orphans --force-recreate --build -d

is-db-created: is-db-up ## check if the database is created
	$(MARIADB) --database=$(APP_NAME) -e "SHOW TABLES;" \
		&& echo "✔ kilist-api database exists" \
		|| { echo "✘ kilist-api database does not exist"; exit 1; }

is-db-test-created: is-db-test-up ## check if the database is created
	$(MARIADB_TEST) --database=$(APP_NAME)-test -e "SHOW TABLES;" \
		&& echo "✔ kilist-api-test database exists" \
		|| { echo "✘ kilist-api-test database does not exist"; exit 1; }

is-db-up: ## Check if db service is up
	@docker ps --filter "name=$(DB_CONTAINER_NAME)" --filter "status=running" --format "{{.Names}}" | grep -q "$(DB_CONTAINER_NAME)" \
		&& echo "✔ $(DB_CONTAINER_NAME) is up" \
		|| { echo "✘ $(DB_CONTAINER_NAME) is not running"; exit 1; }

is-db-test-up: ## Check if db service is up
	@docker ps --filter "name=$(DB_TEST_CONTAINER_NAME)" --filter "status=running" --format "{{.Names}}" | grep -q "$(DB_TEST_CONTAINER_NAME)" \
		&& echo "✔ $(DB_TEST_CONTAINER_NAME) is up" \
		|| { echo "✘ $(DB_TEST_CONTAINER_NAME) is not running"; exit 1; }

db-create: db-wait ## Creates database db
	$(MARIADB) -e "CREATE DATABASE IF NOT EXISTS \`$(APP_NAME)\`;"

db-create-test: db-test-wait ## Creates database db
	$(MARIADB_TEST) -e "CREATE DATABASE IF NOT EXISTS \`$(APP_NAME)-test\`;"

db-drop: db-wait ## Drop database db
	$(MARIADB) -e "DROP DATABASE IF EXISTS \`$(APP_NAME)\`;"

db-drop-test: db-test-wait ## Drop database db
	$(MARIADB_TEST) -e "DROP DATABASE IF EXISTS \`$(APP_NAME)-test\`;"

db-wait: ## Wait for MariaDB to be ready
	@echo "Waiting for MariaDB to be ready..."
	@for i in $$(seq 1 20); do \
		docker exec $(DB_CONTAINER_NAME) mariadb -u root -p"root" -e "SELECT 1;" > /dev/null 2>&1 \
			&& echo "✔ MariaDB is ready" && exit 0; \
		echo "  ...waiting ($$i/20)"; \
		sleep 2; \
	done; \
	echo "✘ MariaDB did not become ready in time"; exit 1

db-test-wait: ## Wait for MariaDB to be ready
	@echo "Waiting for MariaDB to be ready..."
	@for i in $$(seq 1 20); do \
		docker exec $(DB_TEST_CONTAINER_NAME) mariadb -u root -p"root" -e "SELECT 1;" > /dev/null 2>&1 \
			&& echo "✔ MariaDB is ready" && exit 0; \
		echo "  ...waiting ($$i/20)"; \
		sleep 2; \
	done; \
	echo "✘ MariaDB did not become ready in time"; exit 1

test: ## Run test
	make db-drop-test
	make db-create-test
	npm run test

%:
	@:

help: ## This menu
	@echo "Usage: make [target]"
	@echo
	@echo "Available targets:"
	@echo
	@awk -F ':|##' '/^[a-zA-Z_-]+:.*?##/ && !/##hidden/ {printf "  %-20s %s\n", $$1, $$NF}' $(MAKEFILE_LIST) | sort
