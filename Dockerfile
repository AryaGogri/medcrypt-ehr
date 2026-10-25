FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm install

# Copy application source
COPY . .

# Build the frontend SPA for production
RUN npm run build

# Expose standard port
EXPOSE 3000

ENV NODE_ENV=production
ENV PORT=3000

# Start Express server serving production build and APIs
CMD ["npm", "start"]
