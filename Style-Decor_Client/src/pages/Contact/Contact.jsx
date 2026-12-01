import React, { useState } from "react";
import useAxiosPublic from "../../hooks/useAxiosPublic";
import toast from "react-hot-toast";

const Contact = () => {
  const axiosPublic = useAxiosPublic();
  const [formState, setFormState] = useState({ name: "", email: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axiosPublic.post("/contact", formState);
      toast.success("Message sent! Our studio team will reply shortly.");
      setFormState({ name: "", email: "", message: "" });
    } catch {
      toast.error("Could not send message. Please check your details.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-5 md:py-8 lg:py-10">
      <title>Style Decor | Contact Us</title>
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <h1 className="text-2xl md:text-4xl font-serif italic mb-4">
            Contact Us
            <div className="border-b-5 border-[#577F84] max-w-55 mx-auto mt-5"></div>
          </h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Have questions or want to book a decoration service? Reach out to
            StyleDecor — we&apos;re here to help you every step of the way.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-12">
          <div className="bg-white rounded-2xl p-8 shadow-md space-y-6">
            <h2 className="text-2xl font-serif italic font-semibold">
              Get in Touch
            </h2>

            <div>
              <h3 className="font-medium text-lg">Business Hours</h3>
              <p className="text-gray-600">
                9:00 AM – 9:00 PM (Saturday – Thursday)
              </p>
              <p className="text-red-500">Friday: Closed (Holiday)</p>
            </div>

            <div>
              <h3 className="font-medium text-lg">Address</h3>
              <p className="text-gray-600 leading-relaxed">
                StyleDecor Studio <br />
                House 18, Road 12, Sector 4 <br />
                Uttara, Dhaka 1230 <br />
                Bangladesh
              </p>
            </div>

            <div>
              <h3 className="font-medium text-lg">Phone</h3>
              <p className="text-gray-600">
                <a href="tel:+8801700000000" className="link link-hover">
                  +880 1700-000000
                </a>
                <br />
                <a href="tel:+8801900000000" className="link link-hover">
                  +880 1900-000000
                </a>
              </p>
            </div>

            <div>
              <h3 className="font-medium text-lg">Email</h3>
              <p className="text-gray-600">
                <a
                  href="mailto:support@styledecor.com"
                  className="link link-hover"
                >
                  support@styledecor.com
                </a>
                <br />
                <a
                  href="mailto:booking@styledecor.com"
                  className="link link-hover"
                >
                  booking@styledecor.com
                </a>
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-8 shadow-md">
            <h2 className="text-2xl font-semibold mb-6">Send Us a Message</h2>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="Your full name"
                  value={formState.name}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="input input-bordered bg-[#FCFAE0] w-full"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input
                  type="email"
                  placeholder="Your email address"
                  value={formState.email}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, email: e.target.value }))
                  }
                  className="input input-bordered bg-[#FCFAE0] w-full"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Message</label>
                <textarea
                  rows="4"
                  placeholder="Write your message here..."
                  value={formState.message}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      message: e.target.value,
                    }))
                  }
                  className="textarea textarea-bordered bg-[#FCFAE0] w-full"
                  minLength={5}
                  required
                ></textarea>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary w-full"
              >
                {submitting ? "Sending..." : "Send Message"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;
