# Use an official Python runtime as a parent image
FROM python:3.11-slim-bookworm

# Install system dependencies
# nmap for network scanning
# iproute2 for get_local_subnet logic
# speedtest-cli for internet speed tests
RUN apt-get update && apt-get install -y \
    nmap \
    iproute2 \
    speedtest-cli \
    && rm -rf /var/lib/apt/lists/*

# Set the working directory in the container
WORKDIR /app

# Copy the requirements file into the container
COPY requirements.txt .

# Install any needed packages specified in requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of the backend code
COPY . .

# Create directory for scan outputs
RUN mkdir -p scan_output

# Expose the port the app runs on
EXPOSE 8000

# Run the application
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
