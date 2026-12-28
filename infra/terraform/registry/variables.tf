variable "region" {
  type    = string
  default = "us-east-1"
}

variable "repositories" {
  type    = list(string)
  default = ["catalogue-service", "fraud-service", "notification-service", "front-office", "back-office"]
}

variable "images_to_keep" {
  type    = number
  default = 30
}
