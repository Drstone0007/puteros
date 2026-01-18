import argparse
import phishing

def main():
    parser = argparse.ArgumentParser(description="Ethical Offensive Security Toolkit")
    parser.add_argument("--simulate", type=str, required=True, help="Simulation type")
    args = parser.parse_args()

    if args.simulate == "phishing":
        print("Simulating phishing attack...")
        payload = phishing.generate_payload()
        print(f"Generated payload: {payload}")
    else:
        print("Unknown simulation type")

if __name__ == "__main__":
    main()
