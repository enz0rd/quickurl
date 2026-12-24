# quickurl

![QuickURL](/readme_assets/quickurl.jpg)

**quickurl** is a simple and fast URL shortener. Easily convert long, unwieldy links into short, shareable URLs for use in chats, emails, or anywhere else.

## Features

- Instantly shorten URLs
- Clean and intuitive interface
- Reliable and fast redirection
- Built with modern web technologies
- Pro plan 
- Manage shortened links
- Customize link slugs
- Manage expiration time for a shortened link
- Define `x` amount of uses for a shortened link
- Data analytics
- 2FA
- QRCode generator for links
- Password protection for links
- Much more...

## Future features
- Check the [QuickURL Roadmap](https://trello.com/b/AUaolLxK)

Check changelog at [changelog.md](/changelog.md)

## Tech Stack

- **Next.js** – React framework for server-side rendering and API routes
- **Prisma** – ORM for PostgreSQL database
- **React.js** – Frontend UI
- **Tailwind CSS** – Utility-first CSS framework
- **Zod** – TypeScript-first schema validation
- **React Hook Form** – Form state management
- **Lucide Icons** – Icon library

## Getting Started

1. **Clone the repository:**
    ```bash
    git clone https://github.com/yourusername/quickurl.git
    cd quickurl
    ```

2. **Install dependencies:**
    ```bash
    npm install
    ```

3. **Start the local services** (Postgres, Redis + HTTP proxy, Mailpit):
    ```bash
    docker compose up -d
    ```

4. **Set up environment variables:**
    ```bash
    cp env.local.sample .env
    ```
    The sample works as is with the services above. For a hosted setup, see `.env.example`.

5. **Run database migrations:**
    ```bash
    npx prisma migrate deploy && npx prisma generate
    ```

6. **Start the development server:**
    ```bash
    npm run dev
    ```

The app runs at http://localhost:3000 and outgoing e-mails show up at http://localhost:8025.
In production set `CRON_SECRET`, otherwise the cron routes refuse every request.
To run the security regression tests, build and start the app (`npm run build && npm start`), then `npm run test:security` (localhost only).
Stripe checkout needs real test keys in `.env`.

## Contributing

Contributions are welcome! Please open issues or submit pull requests for improvements or bug fixes.

## License

This project is licensed under the MIT License.
