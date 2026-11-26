# smpl-blg

A minimal photo blog. Drop a JPEG into a folder and it shows up on the site, with resized versions and EXIF info (camera, lens, exposure, date) generated automatically.

* **Backend:** Spring Boot 4 / Java 25. Scans the image directory, resizes, and serves a small JSON API.
* **Frontend:** Vue 3 + Vuetify, built with Vite and bundled into the backend jar as static content.

## Adding images

Every post is a directory inside the image path. The directory name is the post's title:

```
images/
└── SOHO London/
    └── P1000861.jpg          ← drop a single JPEG here
```

The image directory is rescanned every 5 minutes. A directory with exactly one JPEG gets processed:

```
images/
└── SOHO London/
    ├── original-P1000861.jpg   (renamed original)
    ├── big-P1000861.jpg        (2160 px)
    └── small-P1000861.jpg      (720 px)
```

Directories that are empty or start with `.` are skipped. Deleting or renaming a directory removes it from the blog on the next scan.

## Running with Docker (recommended)

The `Dockerfile` does a full multi-stage build (Node for the frontend, Maven for the backend, a slim JRE for runtime), so the host only needs Docker.

```bash
docker build -t smpl-blog .
docker run -d -p 9666:9666 -v /path/to/images:/images smpl-blog
```

Then open http://localhost:9666.

### docker compose

#### Setup

Keep the compose file next to (not inside) a clone of this repo, so your server-specific paths stay out of git:

```
~/Docker/Blog/
├── docker-compose.yml
└── src/                 ← git clone https://github.com/FearlessSpiff/smpl-blg.git src
```

`docker-compose.yml`, here with a prod and a test instance sharing one image:

```yaml
x-blog: &blog
  image: smpl-blog:local
  restart: unless-stopped
  user: "1000:1000"              # owner of the image directories, so generated files get the right owner
  environment: &env
    TZ: Europe/Zurich
    IMAGE_PATH: /images

services:
  blog:
    <<: *blog
    build: ./src                 # only one service builds; the other reuses the image
    container_name: smpl-blog
    environment:
      <<: *env
      SPRING_PROFILES_ACTIVE: prod
      SERVER_PORT: 9666
    ports:
      - "9666:9666"
    volumes:
      - /path/to/images:/images

  blog-test:
    <<: *blog
    container_name: smpl-blog-test
    environment:
      <<: *env
      SPRING_PROFILES_ACTIVE: test
      SERVER_PORT: 9667
    ports:
      - "9667:9667"
    volumes:
      - /path/to/test-images:/images
```

Leave out `blog-test` if you only need one instance.

Start it:

```bash
cd ~/Docker/Blog
docker compose up -d --build
```

The first build takes a few minutes (Maven and npm downloads). Later builds are cached.

#### Everyday commands

All of these run from the folder that holds `docker-compose.yml`:

| Task | Command |
|---|---|
| Deploy new code | `git -C src pull && docker compose up -d --build` |
| Pull in Java / OS security patches | `docker compose build --pull && docker compose up -d` |
| Restart | `docker compose restart` (or `docker compose restart blog-test`) |
| Logs | `docker compose logs -f blog` |
| Status | `docker compose ps` |
| Stop | `docker compose down` |

The container's Java runtime only updates when the image is rebuilt with `--pull`, so do that now and then, and right away when a Java CVE comes out. Check the running version with `docker exec smpl-blog java -version`.

#### Rolling back

```bash
git -C src log --oneline          # find the last good commit
git -C src checkout <commit>
docker compose up -d --build
git -C src checkout main          # go back to main afterwards
```

### Configuration

Any Spring property can be set through an environment variable:

| Property | Env var | Default | Description |
|---|---|---|---|
| `image-path` | `IMAGE_PATH` | `/images` in the container | Directory containing the post folders |
| `server.port` | `SERVER_PORT` | `9666` | HTTP port |
| `camera.skip-35mm-equivalent` | `CAMERA_SKIP35MMEQUIVALENT` | `DC-S9` | Comma-separated camera models that are full-frame, so no 35 mm equivalent focal length is shown |

## Running without Docker

Requires JDK 25 and Maven. Node is downloaded automatically by the build.

```bash
mvn clean install
java -Dimage-path=/path/to/images -jar backend/target/backend-0.0.1-SNAPSHOT.jar
```

Then open http://localhost:9666.

## Development

* Set `image-path` in `backend/src/main/resources/application.properties` (or pass `-Dimage-path=…`)
* Run `BackendApplication` from your IDE
* Start the frontend dev server:
  ```bash
  cd frontend
  npm install
  npm run dev
  ```

## API

| Endpoint | Description |
|---|---|
| `GET /api/v1/images` | All posts with metadata, newest first |
| `GET /api/v1/images/{post}/{file}` | An image file (JPEG) |

## Reverse proxy (nginx)

Proxy everything to the backend. Optionally, serve the image files straight from disk, which is faster and lets you cache them aggressively. `root` must be the same directory that's mounted as `/images`:

```nginx
location ~* ^/api/v1/images/[^/]+/[^/]+\.(jpeg|jpg)$ {
    access_log off;
    expires 365d;

    limit_except GET HEAD {
        deny all;
    }

    rewrite ^/api/v1/images/(.*)$ /$1 break;
    root /path/to/images;
    autoindex off;
}

location / {
    proxy_pass http://<backend-host>:9666;
}
```

## TODO
* Maybe show camera model
* Show DownloadablePolaroid also on mobile and set size correctly
* Add paging and endless scroll
* Maybe add a new Maven module `smpl-blg-application` that bundles the other two, and rename those to `smpl-blg-frontend` and `smpl-blg-backend`
