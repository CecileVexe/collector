output "registry" {
  value = split("/", values(aws_ecr_repository.this)[0].repository_url)[0]
}

output "repository_urls" {
  value = { for name, repository in aws_ecr_repository.this : name => repository.repository_url }
}
