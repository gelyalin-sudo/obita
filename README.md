# Обита

Интерактивный прототип сервиса персональных интерьеров. В [публичной версии](https://gelyalin-sudo.github.io/obita/) доступны 3D-прогулка, планировка, визуализации, подбор мебели и редактор концепции.

Прямая ссылка на прогулку: [квартира в Уфе](https://gelyalin-sudo.github.io/obita/tour/). Она открывает 3D-тур сразу, без главного экрана.

Исходные HTML, CSS, JavaScript и ресурсы находятся в `src/`. Для локальной сборки нужна Node.js 22.

```sh
npm run build
python3 -m http.server 8000 --directory dist
```

Предпросмотр доступен на [localhost:8000](http://localhost:8000/). На каждом пуше в `main` GitHub Actions собирает `dist/` и публикует его через GitHub Pages. Workflow также можно запустить из вкладки Actions.
