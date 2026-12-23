import string
import sys


def main():
    template_path, *pairs = sys.argv[1:]
    values = dict(pair.split("=", 1) for pair in pairs)
    with open(template_path, encoding="utf-8") as template:
        print(string.Template(template.read()).substitute(values))


if __name__ == "__main__":
    main()
