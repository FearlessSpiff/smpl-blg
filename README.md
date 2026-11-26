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

```yaml
services:
  blog:
    build: ./smpl-blg            # path to this repo
    restart: unless-stopped
    user: "1000:1000"            # owner of the image directory, so generated files get the right owner
    environment:
      SPRING_PROFILES_ACTIVE: prod
      IMAGE_PATH: /images
      TZ: Europe/Zurich
    ports:
      - "9666:9666"
    volumes:
      - /path/to/images:/images
```

To update: `git pull && docker compose up -d --build`

A second instance (e.g. a test blog) is just another service with a different port (`SERVER_PORT`) and image volume.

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
