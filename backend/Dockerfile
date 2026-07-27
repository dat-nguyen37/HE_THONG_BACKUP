### Usage: 
# Build: $ docker build --no-cache -t ecotel_backend:latest .
# Run: $ docker run -d -p 8888:8888 ecotel_backend:latest

FROM node:20

## Install MongoDB Database Tools + PostgreSQL client (pg_dump) + MySQL client (mysqldump) + MSSQL client (sqlcmd)
ENV ACCEPT_EULA=Y
ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y \
    gnupg \
    curl \
    postgresql-client \
    default-mysql-client \
    && curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | gpg --dearmor -o /usr/share/keyrings/mongodb-server-7.0.gpg \
    && echo "deb [ signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] http://repo.mongodb.org/apt/debian bookworm/mongodb-org/7.0 main" | tee /etc/apt/sources.list.d/mongodb-org-7.0.list \
    && curl -fsSL https://packages.microsoft.com/keys/microsoft.asc | gpg --dearmor -o /usr/share/keyrings/microsoft-prod.gpg \
    && echo "deb [ signed-by=/usr/share/keyrings/microsoft-prod.gpg ] https://packages.microsoft.com/debian/12/prod bookworm main" | tee /etc/apt/sources.list.d/mssql-release.list \
    && apt-get update \
    && apt-get install -y mongodb-database-tools mssql-tools18 \
    && echo 'export PATH="$PATH:/opt/mssql-tools18/bin"' >> ~/.bashrc \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

## Create app directory
WORKDIR /usr/src/app

## Install app dependencies
## A wildcard is used to ensure both package.json AND package-lock.json are 
## copied where available (npm@5+)
COPY package*.json ./

# Clean & Install dependencies
RUN npm ci 

## Bundle app source
COPY . .

RUN npm run build

## Production port
EXPOSE 8080

## Development port 
#EXPOSE 8888
#CMD [ "npm", "run", "start:staging" ]
# Start the application with multiple commands
# CMD ["sh", "-c", "npm run migrate && npm run seed:all && npm run start:staging"]

# Copy entrypoint script and give execute permissions
COPY entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

# Use entrypoint script to handle migrations & app startup
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]