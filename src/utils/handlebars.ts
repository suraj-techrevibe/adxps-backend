import Handlebars from "handlebars";

Handlebars.registerHelper(
  "ifEq",
  function (this: any, a: any, b: any, options: Handlebars.HelperOptions) {
    if (a === b) {
      return options.fn(this);
    } else {
      return options.inverse(this);
    }
  }
);

Handlebars.registerHelper("inc", function (value) {
  return parseInt(value) + 1;
});

export default Handlebars;
