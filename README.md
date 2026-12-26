# 하나 둘 셋 (Hana Dul Set)

A static web app for practicing Korean numbers, months, days of the week, counters, and beginner TOPIK I words and grammar. It's plain HTML, CSS and JavaScript with no build step and no server. Progress is saved in each player's browser.

To play locally, open `app/index.html` in a browser.

The app is in English and Japanese. It follows the browser's language, and the button on the home page switches. To link straight to one version, add `?lang=ja` or `?lang=en` to the address.

## Change the words

All the content is in `data/korean-data.xlsx`. Its first sheet explains the columns.

1. Edit the workbook, save it and close it.
2. Run `python tools/build_data.py` (the first time, run `pip install openpyxl`). It checks the workbook and writes `app/js/data.js`. If a row has a problem, it names the row and changes nothing.
3. Refresh the app.

Japanese meanings and hints are in the columns headed *Japanese*. Where one is blank, the app shows the English. The app's own buttons and messages are in `app/js/strings.js`.

The *TOPIK 1* sheets hold the beginner words, grammar patterns and example sentences. Put `{braces}` around the part of a sentence to hide in Fill in the blank. The words are a starter selection, not an official TOPIK list.

A new sheet with the same headings as *Months* becomes a new deck. *Bigger numbers*, *Dates and times* and *Counting things* make up their own questions, the last one from the *Counters* sheet.

Flashcards go through every card in the chosen sets. Each answer schedules when a card is due again, from the same day for a miss to two weeks for a card you keep knowing, and due cards come first.

## Put it on Azure for free

Use **Azure Static Web Apps** on the **Free** plan (not App Service).

### From GitHub, so every push updates the site

1. Push this folder to a GitHub repository.
2. In the Azure portal, create a **Static Web App**. Choose the **Free** plan, then **GitHub** as the source, and pick the repository and branch.
3. Under build details choose **Custom**. Set the app location to `/app` and leave the API and output locations empty.
4. Create it. Azure adds a workflow file to the repository and publishes the site at an `azurestaticapps.net` address.

After changing the workbook, commit `data.js` as well: Azure doesn't read the Excel file.

### From this computer, without GitHub

1. Create the Static Web App with **Other** as the source.
2. Copy its deployment token from **Manage deployment token**.
3. In this folder, run:

   ```
   npx @azure/static-web-apps-cli deploy ./app --env production --deployment-token <token>
   ```

Treat the token like a password and don't commit it.

## Files

| Path | What it is |
| --- | --- |
| `app/` | The website. This is the only folder that gets published. |
| `app/js/korean.js` | Number words, romanization and answer checking |
| `app/js/questions.js` | Decks, question building and wrong answers |
| `app/js/app.js` | Screens and games |
| `app/js/art.js` | Card pictures |
| `app/js/strings.js` | Interface text in both languages |
| `app/staticwebapp.config.json` | Azure settings: security headers and caching |
| `tests/` | Run with `node --test "tests/*.test.js"` |
